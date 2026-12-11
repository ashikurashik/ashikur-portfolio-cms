// Server-only Supabase client for admin auth (v4).
//
// Used ONLY by server code (lib/auth.ts and app/api/auth/*). This file must
// never be imported by a client component: it reads SUPABASE_SERVICE_ROLE_KEY,
// which bypasses Row Level Security and must never reach the browser.
// The key is never hardcoded and never logged. When the env vars below are
// not set, every helper here returns "not configured" and the app falls back
// to the local JSON/in-memory store exactly as in v3.
//
// Required env vars (set in Vercel, never committed):
//   SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) — the Supabase project URL
//   SUPABASE_SERVICE_ROLE_KEY                  — the service_role key
//
// Tables (see supabase/admin-auth.sql — created by a separate step):
//   public.admin_accounts (id uuid, email text unique, password_hash text, created_at timestamptz)
//   public.admin_sessions (token text primary key, email text, expires_at bigint, created_at timestamptz)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface AdminAccount {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface AdminSessionRow {
  token: string;
  email: string;
  expires_at: number;
  created_at: string;
}

export function getSupabaseAdminUrl(): string {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseAdminUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(getSupabaseAdminUrl(), process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}

function requireClient(): SupabaseClient {
  const client = getSupabaseAdmin();
  if (!client) throw new Error("Supabase admin is not configured");
  return client;
}

function throwIfError(error: { message: string } | null, context: string): void {
  if (error) throw new Error(`Supabase ${context} failed: ${error.message}`);
}

export async function adminExists(): Promise<boolean> {
  const client = requireClient();
  const { count, error } = await client
    .from("admin_accounts")
    .select("id", { count: "exact", head: true });
  throwIfError(error, "admin check");
  return (count ?? 0) > 0;
}

export async function getAdmin(email: string): Promise<AdminAccount | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_accounts")
    .select("id, email, password_hash, created_at")
    .eq("email", email)
    .maybeSingle();
  throwIfError(error, "admin lookup");
  return (data as AdminAccount | null) ?? null;
}

export async function createAdmin(email: string, passwordHash: string): Promise<AdminAccount> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_accounts")
    .insert({ email, password_hash: passwordHash })
    .select("id, email, password_hash, created_at")
    .single();
  throwIfError(error, "admin creation");
  return data as AdminAccount;
}

export async function getSession(token: string): Promise<AdminSessionRow | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("admin_sessions")
    .select("token, email, expires_at, created_at")
    .eq("token", token)
    .maybeSingle();
  throwIfError(error, "session lookup");
  return (data as AdminSessionRow | null) ?? null;
}

export async function createSessionRow(
  token: string,
  email: string,
  expiresAt: number,
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("admin_sessions")
    .insert({ token, email, expires_at: expiresAt });
  throwIfError(error, "session creation");
}

export async function deleteSession(token: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("admin_sessions").delete().eq("token", token);
  throwIfError(error, "session deletion");
}
