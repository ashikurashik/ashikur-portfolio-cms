// Server-only current-content resolver (v9).
//
// Bug fixed: admin edits (e.g. adding a Certification) were saved to
// the local file/in-memory store (lib/store getDb/saveDb), which is
// read-only and per-instance on Vercel, so additions disappeared and
// the homepage kept reading the seed. Auth (v4), contact messages
// (v6) and theme (v7) already persist in Supabase; content now does
// too, as one JSON row in public.site_content (supabase/content.sql).
//
// Read order: seed -> local db.json content -> Supabase site_content
// overlay. Because the starting point is the current live content,
// the first admin save writes the full current content plus the new
// edit into site_content — no existing content is lost.
//
// Write order: Supabase first (throw on failure so callers return 500
// instead of claiming success), then the local store as fallback.
//
// Not content, never stored in site_content: theme (site_theme),
// admin/sessions (admin_accounts/admin_sessions), messages
// (contact_messages), logs (local only).
import { seedDb } from "./seed";
import { getDb, saveDb, type Db } from "./store";
import {
  getSiteContent,
  saveSiteContent,
  isSupabaseAdminConfigured,
} from "./supabaseAdmin";
import { getCurrentTheme } from "./themeServer";

export const CONTENT_KEYS = [
  "profile",
  "hero",
  "about",
  "services",
  "skills",
  "experiences",
  "education",
  "projects",
  "certifications",
  "testimonials",
  "whyHire",
  "socialLinks",
  "navItems",
  "settings",
  "media",
] as const;

export type ContentKey = (typeof CONTENT_KEYS)[number];

const ARRAY_KEYS: ReadonlySet<string> = new Set([
  "services",
  "skills",
  "experiences",
  "education",
  "projects",
  "certifications",
  "testimonials",
  "whyHire",
  "socialLinks",
  "navItems",
  "media",
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Pick only the content keys out of a Db (deep clone). */
export function extractContent(db: Db): Record<string, unknown> {
  const src = db as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of CONTENT_KEYS) {
    out[key] = structuredClone(src[key]);
  }
  return out;
}

function overlayContent(
  db: Db,
  content: Record<string, unknown> | null | undefined,
): void {
  if (!content) return;
  const target = db as unknown as Record<string, unknown>;
  for (const key of CONTENT_KEYS) {
    const value = content[key];
    if (value === undefined) continue;
    if (ARRAY_KEYS.has(key)) {
      // Arrays replace wholly so deletions in admin actually stick.
      if (Array.isArray(value)) target[key] = structuredClone(value);
    } else if (isPlainObject(value)) {
      // Singleton objects merge over the base so a missing/new field
      // in an older saved row falls back to the seed/local value.
      const base = isPlainObject(target[key]) ? target[key] : {};
      target[key] = { ...base, ...structuredClone(value) };
    }
    // Wrong-typed values are ignored, keeping seed/local content.
  }
}

/** Current full Db: seed + local content + Supabase content + theme. */
export async function getCurrentDb(): Promise<Db> {
  const local = getDb();
  const db = structuredClone(seedDb) as Db;
  // Local db.json / in-memory content is the pre-v9 live content.
  overlayContent(db, extractContent(local));
  // Supabase wins once the site_content row exists.
  overlayContent(db, await getSiteContent());
  db.theme = await getCurrentTheme();
  // Non-content fields stay local (real sources: Supabase auth tables
  // and contact_messages; these are only the local fallback/cache).
  db.messages = structuredClone(local.messages ?? []);
  db.logs = structuredClone(local.logs ?? []);
  db.admin = structuredClone(local.admin ?? null);
  db.sessions = structuredClone(local.sessions ?? []);
  return db;
}

/**
 * Persist content. Supabase first when configured — a failure throws
 * and nothing is claimed saved. Local store is always updated too as
 * the no-Supabase fallback / warm-instance cache.
 */
export async function saveCurrentDb(db: Db): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    await saveSiteContent(extractContent(db));
  }
  saveDb(db);
}
