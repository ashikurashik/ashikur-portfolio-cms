import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { getDb, saveDb } from "./store";

export const SESSION_COOKIE = "admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function hashPassword(pw: string) { return bcrypt.hash(pw, 10); }
export async function verifyPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }

export function createSession(db: ReturnType<typeof getDb>): string {
  const token = randomUUID();
  db.sessions = db.sessions.filter((s) => s.expiresAt > Date.now());
  db.sessions.push({ token, expiresAt: Date.now() + SESSION_TTL_MS });
  saveDb(db);
  return token;
}

export function getSessionToken(): string | undefined {
  return cookies().get(SESSION_COOKIE)?.value;
}

export function isAuthenticated(): boolean {
  const token = getSessionToken();
  if (!token) return false;
  const db = getDb();
  return db.sessions.some((s) => s.token === token && s.expiresAt > Date.now());
}

export function destroySession() {
  const token = getSessionToken();
  if (token) {
    const db = getDb();
    db.sessions = db.sessions.filter((s) => s.token !== token);
    saveDb(db);
  }
}
