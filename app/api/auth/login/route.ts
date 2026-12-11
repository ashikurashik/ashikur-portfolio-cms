import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import { verifyPassword, createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const db = getDb();
  if (!db.admin) return NextResponse.json({ error: "No admin yet. Go to /admin/setup first." }, { status: 400 });
  if (email !== db.admin.email || !(await verifyPassword(String(password || ""), db.admin.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  const token = createSession(db);
  logActivity(db, "login", `Admin logged in: ${email}`);
  saveDb(db);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return res;
}
