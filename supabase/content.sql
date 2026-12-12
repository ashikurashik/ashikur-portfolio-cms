-- Portfolio CMS v9: admin content persistence.
-- Run once in the Supabase SQL Editor. Safe to re-run.
--
-- Why: before v9, admin edits (services, certifications, projects,
-- profile, ...) were saved to the local file/in-memory store, which is
-- read-only and per-instance on Vercel — so added items disappeared.
-- Now the whole site content (profile/hero/about/services/skills/
-- experiences/education/projects/certifications/testimonials/whyHire/
-- socialLinks/navItems/settings/media) is one JSON row (id = 1) in
-- public.site_content, written only by the server-side service_role
-- client. Theme stays in public.site_theme (v7), contact messages in
-- public.contact_messages (v6), admin auth in admin_accounts (v4).
--
-- RLS is on with no public policies, and the GRANT below is required
-- or service_role gets permission denied (42501), exactly like
-- admin_accounts in v5 and site_theme in v7.
--
-- First save is safe: the app starts from the current seed/db.json
-- content and writes the full content + the new edit, so no existing
-- content is lost when this row is first created.

create table if not exists public.site_content (
  id int primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

grant all on table public.site_content to service_role;

-- Media uploads (v9): public bucket, written by service_role only,
-- read via public URL. Safe to re-run.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

notify pgrst, 'reload schema';
