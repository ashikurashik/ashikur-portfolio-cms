import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { hashPassword, createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const db = getDb();
  if (db.admin) return NextResponse.json({ error: "Admin already exists. Use /admin/login." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""))) return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  if (String(password || "").length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  db.admin = { email: String(email), passwordHash: await hashPassword(String(password)), createdAt: new Date().toISOString() };
  logActivity(db, "setup", `Admin account created for ${email}`);
  const token = createSession(db);
  saveDb(db);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return res;
}
export async function GET() { return NextResponse.json({ setupDone: Boolean(getDb().admin) }); }
