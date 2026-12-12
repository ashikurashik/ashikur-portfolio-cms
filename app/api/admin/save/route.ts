import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { getCurrentDb, saveCurrentDb } from "@/lib/contentServer";
import { isAuthenticated } from "@/lib/auth";
import {
  isSupabaseAdminConfigured,
  updateContactMessageRead,
  deleteContactMessage,
} from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

/** Save singleton sections: { section: "profile"|"hero"|"about"|"settings", data }.
 *  Also handles messages: { section: "message", id, read?, delete? }
 *  v9: singleton sections persist via Supabase site_content
 *  (getCurrentDb/saveCurrentDb); messages keep the v6
 *  contact_messages logic and only touch the local store. */
export async function POST(req: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body.section === "message") {
    const db = getDb();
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
    saveDb(db);
    return NextResponse.json({ ok: true });
  } else if (["profile", "hero", "about", "settings"].includes(body.section)) {
    const db = await getCurrentDb();
    const section = body.section as "profile" | "hero" | "about" | "settings";
    const dbRecord = db as unknown as Record<string, Record<string, unknown>>;
    dbRecord[section] = { ...dbRecord[section], ...(body.data as Record<string, unknown>) };
    logActivity(db, "update", `Section ${body.section} saved`);
    try {
      await saveCurrentDb(db);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Content save failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
    revalidatePath("/", "layout");
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } else return NextResponse.json({ error: "Unknown section" }, { status: 400 });
}
