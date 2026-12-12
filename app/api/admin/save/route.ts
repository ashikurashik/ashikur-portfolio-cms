import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { isAuthenticated } from "@/lib/auth";
import {
  isSupabaseAdminConfigured,
  updateContactMessageRead,
  deleteContactMessage,
} from "@/lib/supabaseAdmin";

/** Save singleton sections: { section: "profile"|"hero"|"about"|"settings", data }.
 *  Also handles messages: { section: "message", id, read?, delete? } */
export async function POST(req: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const db = getDb();
  if (body.section === "message") {
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Supabase first (v6): the dashboard id is a uuid there. A Supabase
    // failure is reported, not hidden, when Supabase is configured and
    // the id looks like a uuid; local-only ids (msg-...) skip Supabase.
    const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    let supabaseDone = false;
    if (isSupabaseAdminConfigured() && looksLikeUuid) {
      try {
        if (body.delete) await deleteContactMessage(id);
        else if (typeof body.read === "boolean") await updateContactMessageRead(id, body.read);
        else return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
        supabaseDone = true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Message update failed";
        return NextResponse.json({ error: message }, { status: 500 });
      }
    }

    const m = db.messages.find((x) => x.id === id);
    if (!m && !supabaseDone) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (m) {
      if (body.delete) db.messages = db.messages.filter((x) => x.id !== id);
      else if (typeof body.read === "boolean") m.read = body.read;
    }
    logActivity(db, "message", `Message ${id} ${body.delete ? "deleted" : body.read ? "read" : "unread"}`);
  } else if (["profile", "hero", "about", "settings"].includes(body.section)) {
    const section = body.section as "profile" | "hero" | "about" | "settings";
    const dbRecord = db as unknown as Record<string, Record<string, unknown>>;
    dbRecord[section] = { ...dbRecord[section], ...(body.data as Record<string, unknown>) };
    logActivity(db, "update", `Section ${body.section} saved`);
  } else return NextResponse.json({ error: "Unknown section" }, { status: 400 });
  saveDb(db);
  return NextResponse.json({ ok: true });
}
