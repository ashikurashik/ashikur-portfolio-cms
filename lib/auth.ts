import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { getDb, saveDb } from "./store";
import {
  isSupabaseAdminConfigured,
  getSession as getSupabaseSession,
  createSessionRow,
  deleteSession as deleteSupabaseSession,
} from "./supabaseAdmin";

export const SESSION_COOKIE = "admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export async function hashPassword(pw: string) { return bcrypt.hash(pw, 10); }
export async function verifyPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }

/** Local-mode session (v3 behaviour): random token stored in the JSON store. */
export function createSession(db: ReturnType<typeof getDb>): string {
  const token = randomUUID();
  db.sessions = db.sessions.filter((s) => s.expiresAt > Date.now());
  db.sessions.push({ token, expiresAt: Date.now() + SESSION_TTL_MS });
  saveDb(db);
  return token;
}

/** Supabase-mode session: random token stored in public.admin_sessions.
 *  Persists across Vercel serverless instances, unlike the local store. */
export async function createSupabaseSession(email: string): Promise<string> {
  const token = randomUUID();
  await createSessionRow(token, email, Date.now() + SESSION_TTL_MS);
  return token;
}

export function getSessionToken(): string | undefined {
  return cookies().get(SESSION_COOKIE)?.value;
}

/** Async: checks the Supabase session row when Supabase admin is configured,
 *  otherwise falls back to the local JSON/in-memory sessions exactly as in v3. */
export async function isAuthenticated(): Promise<boolean> {
  const token = getSessionToken();
  if (!token) return false;
  if (isSupabaseAdminConfigured()) {
    const session = await getSupabaseSession(token);
    return Boolean(session && session.expires_at > Date.now());
  }
  const db = getDb();
  return db.sessions.some((s) => s.token === token && s.expiresAt > Date.now());
}

/** Email of the currently authenticated admin, or null. */
export async function getAuthenticatedEmail(): Promise<string | null> {
  const token = getSessionToken();
  if (!token) return null;
  if (isSupabaseAdminConfigured()) {
    const session = await getSupabaseSession(token);
    if (!session || session.expires_at <= Date.now()) return null;
    return session.email;
  }
  if (!(await isAuthenticated())) return null;
  return getDb().admin?.email ?? null;
}

export async function destroySession(): Promise<void> {
  const token = getSessionToken();
  if (!token) return;
  if (isSupabaseAdminConfigured()) {
    await deleteSupabaseSession(token);
    return;
  }
  const db = getDb();
  db.sessions = db.sessions.filter((s) => s.token !== token);
  saveDb(db);
}
