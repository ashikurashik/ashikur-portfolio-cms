import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { logActivity, COLLECTIONS, type CollectionName } from "@/lib/store";
import { getCurrentDb, saveCurrentDb } from "@/lib/contentServer";
import { isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function guard() { return (await isAuthenticated()) ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }

// Collections whose items have a `visible` flag on the public site.
const VISIBLE_COLLECTIONS: ReadonlySet<string> = new Set([
  "services", "skills", "experiences", "education",
  "certifications", "testimonials", "socialLinks", "navItems",
]);

function nextSortOrder(list: Record<string, unknown>[]): number {
  return list.reduce((max, x) => Math.max(max, Number(x.sortOrder) || 0), 0) + 1;
}

/** Generic CRUD for list collections. Body: { action, collection, item?, id?, ids? }
 *  actions: create | update | delete | duplicate | reorder
 *  v9: reads/writes go through getCurrentDb/saveCurrentDb so edits
 *  persist in Supabase site_content, not the per-instance local store. */
export async function POST(req: Request) {
  const g = await guard(); if (g) return g;
  const body = await req.json().catch(() => ({}));
  const { action, collection, item, id, ids } = body as { action: string; collection: CollectionName; item?: Record<string, unknown>; id?: string; ids?: string[] };
  if (!COLLECTIONS.includes(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const db = await getCurrentDb();
  const list = db[collection] as Record<string, unknown>[];
  if (action === "create") {
    const created: Record<string, unknown> = { ...item, id: `${collection}-${Date.now()}` };
    // v9 defaults so a newly added item actually shows on the site
    // even if the form sent empty/missing fields.
    if (!Number(created.sortOrder)) created.sortOrder = nextSortOrder(list);
    if (VISIBLE_COLLECTIONS.has(collection) && created.visible === undefined) created.visible = true;
    if (collection === "projects" && created.published === undefined) created.published = true;
    list.push(created); logActivity(db, "create", `${collection}: ${String(item?.title || item?.name || created.id)}`);
  } else if (action === "update") {
    const i = list.findIndex((x) => x.id === id); if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list[i] = { ...list[i], ...item, id }; logActivity(db, "update", `${collection}: ${String(id)}`);
  } else if (action === "delete") {
    const i = list.findIndex((x) => x.id === id); if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list.splice(i, 1); logActivity(db, "delete", `${collection}: ${String(id)}`);
  } else if (action === "duplicate") {
    const src = list.find((x) => x.id === id); if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list.push({ ...src, id: `${collection}-${Date.now()}`, sortOrder: nextSortOrder(list), title: src.title ? `${String(src.title)} (copy)` : src.title, name: src.name ? `${String(src.name)} (copy)` : src.name });
    logActivity(db, "duplicate", `${collection}: ${String(id)}`);
  } else if (action === "reorder") {
    const ordered = (ids || []).map((oid) => list.find((x) => x.id === oid)).filter(Boolean);
    if (ordered.length === list.length) { ordered.forEach((x, idx) => { (x as Record<string, unknown>).sortOrder = idx + 1; }); db[collection] = ordered as never; }
  } else return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  try {
    await saveCurrentDb(db);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Content save failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  revalidatePath("/", "layout");
  revalidatePath("/");
  return NextResponse.json({ ok: true, data: db[collection] });
}
