-- Personal Portfolio CMS — Supabase admin auth tables (v4)
-- Run in the Supabase SQL Editor AFTER creating the project, before
-- connecting the app. No secrets in this file.
--
-- Security notes:
-- - RLS is ENABLED on both tables and NO policies are created for the
--   anon/authenticated roles, so no client (browser) query can read or
--   write these tables — including password_hash.
-- - The app accesses these tables ONLY with the service_role key, from
--   server-side code (lib/supabaseAdmin.ts). The service_role key bypasses
--   RLS by design; it must live only in the SUPABASE_SERVICE_ROLE_KEY env
--   var (Vercel), never in the repo and never in client code.
-- - Passwords are stored only as bcrypt hashes (created by the app's
--   /admin/setup route). Never insert a plaintext password here.

create extension if not exists "pgcrypto";

-- ---------- admin accounts (one row per admin; setup creates the first) ----------
create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_accounts enable row level security;
-- No RLS policies: service_role only. Do NOT add a public/anon read policy
-- on this table — password_hash must never be readable from the browser.

-- ---------- admin sessions (one row per login; 7-day expiry) ----------
create table if not exists public.admin_sessions (
  token text primary key,
  email text not null,
  expires_at bigint not null,
  created_at timestamptz not null default now()
);
alter table public.admin_sessions enable row level security;
-- No RLS policies: service_role only.

-- Optional housekeeping: delete expired sessions (run manually or on a schedule).
-- delete from public.admin_sessions where expires_at < (extract(epoch from now()) * 1000)::bigint;
