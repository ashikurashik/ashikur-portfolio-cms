import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";

/** Save singleton sections: { section: "profile"|"hero"|"about"|"settings", data }.
 *  Also handles messages: { section: "message", id, read?, delete? } */
export async function POST(req: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const db = getDb();
  if (body.section === "message") {
    const m = db.messages.find((x) => x.id === body.id); if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (body.delete) db.messages = db.messages.filter((x) => x.id !== body.id);
    else if (typeof body.read === "boolean") m.read = body.read;
    logActivity(db, "message", `Message ${body.id} ${body.delete ? "deleted" : body.read ? "read" : "unread"}`);
  } else if (["profile", "hero", "about", "settings"].includes(body.section)) {
    const section = body.section as "profile" | "hero" | "about" | "settings";
    const dbRecord = db as unknown as Record<string, Record<string, unknown>>;
    dbRecord[section] = { ...dbRecord[section], ...(body.data as Record<string, unknown>) };
    logActivity(db, "update", `Section ${body.section} saved`);
  } else return NextResponse.json({ error: "Unknown section" }, { status: 400 });
  saveDb(db);
  return NextResponse.json({ ok: true });
}
