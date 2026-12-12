-- Portfolio CMS v7: site theme / design customization.
-- Run once in the Supabase SQL Editor. Safe to re-run.
-- The theme is one JSON row (id = 1) written only by the server-side
-- service_role client; RLS is on with no public policies, and the
-- GRANT below is required or service_role gets permission denied
-- (42501), exactly like admin_accounts in v5.

create table if not exists public.site_theme (
  id int primary key check (id = 1),
  theme jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_theme enable row level security;

grant all on table public.site_theme to service_role;

notify pgrst, 'reload schema';
