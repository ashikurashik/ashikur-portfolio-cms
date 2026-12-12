import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { isSupabaseAdminConfigured, createContactMessage } from "@/lib/supabaseAdmin";
import { sendContactNotification } from "@/lib/notifyEmail";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  // Honeypot: bots fill "website"; humans never see it.
  if (body.website) return NextResponse.json({ ok: true });
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();
  const phone = String(body.phone || "").trim().slice(0, 30);
  const subject = String(body.subject || "").trim().slice(0, 200);
  if (name.length < 2 || name.length > 100) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  if (message.length < 5 || message.length > 5000) return NextResponse.json({ error: "Message is required." }, { status: 400 });

  const createdAt = new Date().toISOString();
  let savedId = `msg-${Date.now()}`;

  // (a) Supabase persistence (v6): survives Vercel serverless instances.
  // Fail-safe: a Supabase failure must not lose the message — the local
  // save below still runs, and the error is logged server-side only.
  if (isSupabaseAdminConfigured()) {
    try {
      const row = await createContactMessage({ name, email, phone, subject, message });
      savedId = row.id;
    } catch (err) {
      console.error(
        `[contact] Supabase save failed: ${err instanceof Error ? err.message : "unknown error"}`,
      );
    }
  }

  // (b) Local fallback/cache, exactly as before.
  // v9 note: local saveDb ONLY — never saveCurrentDb here, or a stale
  // local copy could overwrite Supabase site_content.
  const db = getDb();
  db.messages.unshift({ id: savedId, name, email, phone, subject, message, read: false, createdAt });
  logActivity(db, "contact", `New contact message from ${name}`);
  saveDb(db);

  // (c) Email notification (v6), fail-safe: never fails the submission.
  try {
    await sendContactNotification({ name, email, phone, subject, message, createdAt });
  } catch (err) {
    console.error(
      `[contact] Email notification failed: ${err instanceof Error ? err.message : "unknown error"}`,
    );
  }

  return NextResponse.json({ ok: true });
}
