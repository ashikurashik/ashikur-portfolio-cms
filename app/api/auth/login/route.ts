import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import {
  verifyPassword,
  createSession,
  createSupabaseSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { isSupabaseAdminConfigured, getAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const emailStr = String(email || "");
  const passwordStr = String(password || "");

  // Supabase mode: verify bcrypt against public.admin_accounts, then create
  // a session row in public.admin_sessions (persists across instances).
  if (isSupabaseAdminConfigured()) {
    try {
      const admin = await getAdmin(emailStr);
      if (!admin || !(await verifyPassword(passwordStr, admin.password_hash))) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      const token = await createSupabaseSession(emailStr);
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS });
      return res;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // Local mode (v3 behaviour, unchanged).
  const db = getDb();
  if (!db.admin) return NextResponse.json({ error: "No admin yet. Go to /admin/setup first." }, { status: 400 });
  if (emailStr !== db.admin.email || !(await verifyPassword(passwordStr, db.admin.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  const token = createSession(db);
  logActivity(db, "login", `Admin logged in: ${emailStr}`);
  saveDb(db);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS });
  return res;
}
