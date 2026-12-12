// Server-only Supabase client for admin auth (v4).
//
// Used ONLY by server code (lib/auth.ts and app/api/auth/*). This file must
// never be imported by a client component: it reads SUPABASE_SERVICE_ROLE_KEY,
// which bypasses Row Level Security and must never reach the browser.
// The key is never hardcoded and never logged. When the env vars below are
// not set, every helper here returns "not configured" and the app falls back
// to the local JSON/in-memory store exactly as in v3.
//
// Required env vars (set in Vercel, never committed):
//   SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) — the Supabase project URL
//   SUPABASE_SERVICE_ROLE_KEY                  — the service_role key
//
// Tables (see supabase/admin-auth.sql — created by a separate step):
//   public.admin_accounts (id uuid, email text unique, password_hash text, created_at timestamptz)
//   public.admin_sessions (token text primary key, email text, expires_at bigint, created_at timestamptz)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sanitizeTheme, type ThemeSettings } from "./theme";

export interface AdminAccount {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface AdminSessionRow {
  token: string;
  email: string;
  expires_at: number;
  created_at: string;
}

export function getSupabaseAdminUrl(): string {
  return (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
}

function getServiceRoleKey(): string {
  // Trim stray whitespace/quotes from a copy-pasted key in Vercel.
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim().replace(/^["']|["']$/g, "");
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseAdminUrl() && getServiceRoleKey());
}

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(getSupabaseAdminUrl(), getServiceRoleKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
      // v8: never let Next's Data Cache serve stale Supabase reads
      // (theme saved in admin but homepage kept old colors in v7 test).
      global: {
        fetch: (input: RequestInfo | URL, init?: RequestInit) =>
          fetch(input, { ...init, cache: "no-store" }),
      },
    });
  }
  return adminClient;
}

/** Safe diagnostics: never returns any part of the key. */
export function getSupabaseAdminDiagnostics(): {
  configured: boolean;
  urlHost: string;
  keyLength: number;
  keyLooksLikeJwt: boolean;
} {
  const url = getSupabaseAdminUrl();
  const key = getServiceRoleKey();
  let host = "";
  try {
    host = url ? new URL(url).host : "";
  } catch {
    host = "invalid-url";
  }
  return {
    configured: isSupabaseAdminConfigured(),
    urlHost: host,
    keyLength: key.length,
    keyLooksLikeJwt: key.startsWith("eyJ"),
  };
}

function requireClient(): SupabaseClient {
  const client = getSupabaseAdmin();
  if (!client) throw new Error("Supabase admin is not configured");
  return client;
}

function throwIfError(
  error: { message?: string; code?: string; details?: string; hint?: string } | null,
  context: string,
): void {
  if (error) {
    // v4 hid the real cause: error.message was empty, so the API only
    // returned "Supabase admin check failed: ". Include every field
    // PostgREST/supabase-js gives, so the cause is visible next time.
    const detail = [
      error.message || "(no message)",
      error.code ? `code=${error.code}` : "",
      error.details ? `details=${error.details}` : "",
      error.hint ? `hint=${error.hint}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    throw new Error(`Supabase ${context} failed: ${detail}`);
  }
}

export async function adminExists(): Promise<boolean> {
  const client = requireClient();
  // Plain select, no count/head: the count query was the one failing
  // with an empty message. One row is enough to know an admin exists.
  const { data, error } = await client.from("admin_accounts").select("id").limit(1);
  throwIfError(error, "admin check");
  return (data?.length ?? 0) > 0;
}

export async function getAdmin(email: string): Promise<AdminAccount | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_accounts")
    .select("id, email, password_hash, created_at")
    .eq("email", email)
    .maybeSingle();
  throwIfError(error, "admin lookup");
  return (data as AdminAccount | null) ?? null;
}

export async function createAdmin(email: string, passwordHash: string): Promise<AdminAccount> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_accounts")
    .insert({ email, password_hash: passwordHash })
    .select("id, email, password_hash, created_at")
    .single();
  throwIfError(error, "admin creation");
  return data as AdminAccount;
}

export async function getSession(token: string): Promise<AdminSessionRow | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_sessions")
    .select("token, email, expires_at, created_at")
    .eq("token", token)
    .maybeSingle();
  throwIfError(error, "session lookup");
  return (data as AdminSessionRow | null) ?? null;
}

export async function createSessionRow(
  token: string,
  email: string,
  expiresAt: number,
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("admin_sessions")
    .insert({ token, email, expires_at: expiresAt });
  throwIfError(error, "session creation");
}

export async function deleteSession(token: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("admin_sessions").delete().eq("token", token);
  throwIfError(error, "session deletion");
}

// ---------- contact messages (v6) ----------
// Table: public.contact_messages (see supabase/schema.sql)
//   id uuid, name text, email text, phone text, subject text,
//   message text, is_read boolean, created_at timestamptz
// Requires: GRANT ALL ON TABLE public.contact_messages TO service_role;

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NewContactMessage {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export async function createContactMessage(
  msg: NewContactMessage,
): Promise<ContactMessageRow> {
  const client = requireClient();
  const { data, error } = await client
    .from("contact_messages")
    .insert({
      name: msg.name,
      email: msg.email,
      phone: msg.phone || null,
      subject: msg.subject || null,
      message: msg.message,
    })
    .select("id, name, email, phone, subject, message, is_read, created_at")
    .single();
  throwIfError(error, "contact message creation");
  return data as ContactMessageRow;
}

export async function listContactMessages(): Promise<ContactMessageRow[]> {
  const client = requireClient();
  const { data, error } = await client
    .from("contact_messages")
    .select("id, name, email, phone, subject, message, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  throwIfError(error, "contact message list");
  return (data as ContactMessageRow[] | null) ?? [];
}

export async function updateContactMessageRead(
  id: string,
  read: boolean,
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("contact_messages")
    .update({ is_read: read })
    .eq("id", id);
  throwIfError(error, "contact message update");
}

export async function deleteContactMessage(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("contact_messages").delete().eq("id", id);
  throwIfError(error, "contact message deletion");
}

// ---------- site theme (v7) ----------
// Table: public.site_theme (see supabase/theme.sql)
//   id int primary key check (id = 1), theme jsonb, updated_at timestamptz
// Requires: GRANT ALL ON TABLE public.site_theme TO service_role;

export async function getSiteTheme(): Promise<ThemeSettings | null> {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const client = requireClient();
    const { data, error } = await client
      .from("site_theme")
      .select("theme")
      .eq("id", 1)
      .maybeSingle();
    if (error) return null; // table missing / no grant yet: public site falls back
    if (!data?.theme) return null;
    return sanitizeTheme(data.theme);
  } catch {
    return null;
  }
}

export async function saveSiteTheme(theme: ThemeSettings): Promise<void> {
  const client = requireClient();
  const clean = sanitizeTheme(theme);
  const { error } = await client.from("site_theme").upsert(
    { id: 1, theme: clean, updated_at: new Date().toISOString() },
    { onConflict: "id" },
  );
  if (error) {
    const detail = [
      error.message || "(no message)",
      error.code ? `code=${error.code}` : "",
      error.hint ? `hint=${error.hint}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    throw new Error(
      `Supabase theme save failed: ${detail}. ` +
        "Run supabase/theme.sql in the Supabase SQL Editor " +
        "(creates public.site_theme and grants service_role) and try again.",
    );
  }
}

// ---------- site content (v9) ----------
// Table: public.site_content (see supabase/content.sql)
//   id int primary key check (id = 1), content jsonb, updated_at timestamptz
// Requires: GRANT ALL ON TABLE public.site_content TO service_role;
// Holds all admin-editable content as one JSON document so edits
// survive Vercel serverless instances (local file store did not).

export async function getSiteContent(): Promise<Record<string, unknown> | null> {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const client = requireClient();
    const { data, error } = await client
      .from("site_content")
      .select("content")
      .eq("id", 1)
      .maybeSingle();
    if (error) return null; // table missing / no grant yet: fall back to seed/local
    if (!data?.content || typeof data.content !== "object" || Array.isArray(data.content)) {
      return null;
    }
    return data.content as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function saveSiteContent(
  content: Record<string, unknown>,
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("site_content").upsert(
    { id: 1, content, updated_at: new Date().toISOString() },
    { onConflict: "id" },
  );
  if (error) {
    const detail = [
      error.message || "(no message)",
      error.code ? `code=${error.code}` : "",
      error.hint ? `hint=${error.hint}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    throw new Error(
      `Supabase content save failed: ${detail}. ` +
        "Run supabase/content.sql in the Supabase SQL Editor " +
        "(creates public.site_content and grants service_role) and try again.",
    );
  }
}

// ---------- media storage (v9) ----------
// Bucket: "media" (public read, service_role write — see content.sql).

export async function uploadMediaFile(
  name: string,
  buffer: Buffer | Uint8Array,
  contentType: string,
): Promise<string> {
  const client = requireClient();
  const { error } = await client.storage
    .from("media")
    .upload(name, buffer, { contentType, upsert: false });
  if (error) {
    throw new Error(
      `Supabase media upload failed: ${error.message || "(no message)"}. ` +
        "Run supabase/content.sql in the Supabase SQL Editor " +
        "(creates the public 'media' storage bucket) and try again.",
    );
  }
  const { data } = client.storage.from("media").getPublicUrl(name);
  return data.publicUrl;
}
