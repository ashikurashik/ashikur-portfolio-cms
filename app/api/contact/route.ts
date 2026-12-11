import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";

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
  const db = getDb();
  db.messages.unshift({ id: `msg-${Date.now()}`, name, email, phone, subject, message, read: false, createdAt: new Date().toISOString() });
  logActivity(db, "contact", `New contact message from ${name}`);
  saveDb(db);
  return NextResponse.json({ ok: true });
}
