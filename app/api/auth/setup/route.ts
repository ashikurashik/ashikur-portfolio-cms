import { NextResponse } from "next/server";
import { getDb, saveDb, logActivity } from "@/lib/store";
import {
  hashPassword,
  createSession,
  createSupabaseSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import {
  isSupabaseAdminConfigured,
  adminExists,
  createAdmin,
} from "@/lib/supabaseAdmin";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const emailStr = String(email || "");
  if (!isValidEmail(emailStr)) return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  if (String(password || "").length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

  // Supabase mode: admin account + session live in Postgres, so setup and
  // login work across Vercel serverless instances.
  if (isSupabaseAdminConfigured()) {
    try {
      if (await adminExists()) return NextResponse.json({ error: "Admin already exists. Use /admin/login." }, { status: 400 });
      await createAdmin(emailStr, await hashPassword(String(password)));
      const token = await createSupabaseSession(emailStr);
      const res = NextResponse.json({ ok: true });
      res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS });
      return res;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Setup failed";
      // Duplicate-email race: the unique constraint fired between the check and the insert.
      if (message.includes("duplicate key") || message.includes("already exists")) {
        return NextResponse.json({ error: "Admin already exists. Use /admin/login." }, { status: 400 });
      }
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  // Local mode (v3 behaviour, unchanged): admin lives in data/db.json.
  // saveDb is try/catch in lib/store.ts, so a read-only filesystem never 500s here.
  const db = getDb();
  if (db.admin) return NextResponse.json({ error: "Admin already exists. Use /admin/login." }, { status: 400 });
  db.admin = { email: emailStr, passwordHash: await hashPassword(String(password)), createdAt: new Date().toISOString() };
  logActivity(db, "setup", `Admin account created for ${emailStr}`);
  const token = createSession(db);
  saveDb(db);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_SECONDS });
  return res;
}

export async function GET() {
  if (isSupabaseAdminConfigured()) {
    try {
      return NextResponse.json({ setupDone: await adminExists() });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Setup check failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
  return NextResponse.json({ setupDone: Boolean(getDb().admin) });
}
