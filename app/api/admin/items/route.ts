import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity, COLLECTIONS, type CollectionName } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";

async function guard() { return (await isAuthenticated()) ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }

/** Generic CRUD for list collections. Body: { action, collection, item?, id?, ids? }
 *  actions: create | update | delete | duplicate | reorder */
export async function POST(req: Request) {
  const g = await guard(); if (g) return g;
  const body = await req.json().catch(() => ({}));
  const { action, collection, item, id, ids } = body as { action: string; collection: CollectionName; item?: Record<string, unknown>; id?: string; ids?: string[] };
  if (!COLLECTIONS.includes(collection)) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const db = getDb();
  const list = db[collection] as Record<string, unknown>[];
  if (action === "create") {
    const created = { ...item, id: `${collection}-${Date.now()}` };
    list.push(created); logActivity(db, "create", `${collection}: ${String((item as Record<string, unknown>)?.title || (item as Record<string, unknown>)?.name || created.id)}`);
  } else if (action === "update") {
    const i = list.findIndex((x) => x.id === id); if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list[i] = { ...list[i], ...item, id }; logActivity(db, "update", `${collection}: ${String(id)}`);
  } else if (action === "delete") {
    const i = list.findIndex((x) => x.id === id); if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list.splice(i, 1); logActivity(db, "delete", `${collection}: ${String(id)}`);
  } else if (action === "duplicate") {
    const src = list.find((x) => x.id === id); if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
    list.push({ ...src, id: `${collection}-${Date.now()}`, title: src.title ? `${String(src.title)} (copy)` : src.title, name: src.name ? `${String(src.name)} (copy)` : src.name });
    logActivity(db, "duplicate", `${collection}: ${String(id)}`);
  } else if (action === "reorder") {
    const ordered = (ids || []).map((oid) => list.find((x) => x.id === oid)).filter(Boolean);
    if (ordered.length === list.length) { ordered.forEach((x, idx) => { (x as Record<string, unknown>).sortOrder = idx + 1; }); db[collection] = ordered as never; }
  } else return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  saveDb(db);
  return NextResponse.json({ ok: true, data: db[collection] });
}
