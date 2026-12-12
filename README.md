# Personal Portfolio CMS + Admin Dashboard

Fresh rebuild for **Md. Ashikur Rahman** — Next.js 14 (App Router) + TypeScript + Tailwind CSS.
No code was copied from the old single-file site; only its content facts were preserved.

## What is inside

- Public site `/` — Hero (typing effect), About, Services, Skills (%), Experience, Education, Projects (featured + category filter + live/GitHub links), Certifications (honest empty state — no invented certificates), Testimonials, Why Hire Me, Contact form, Footer. Every section reads from the data store, not hardcoded components.
- Admin `/admin` — login-gated dashboard with Overview, Profile, Hero, About, Services, Skills, Experience, Education, Projects, Certifications, Testimonials, Contact Messages, Social Links, Navigation, Footer, Resume/CV, SEO, Media Library, Settings, Activity Logs, Backup/Export.
- Data layer — local JSON store at `data/db.json` (seeded on first run from `lib/seed.ts`). Works with **no Supabase keys**.
- Supabase — `lib/supabase.ts` activates only when `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set; `supabase/schema.sql` creates all 16 tables with RLS (public read, authenticated write).
- Contact form — server validation + honeypot spam field, saved to `contact_messages`, admin inbox can mark read/unread and delete.
- Media Library — upload images/PDFs (max 5 MB, type-validated) to `public/uploads/`, list/search/delete, pick URLs for profile/project images.
- SEO — dynamic metadata from Settings, `sitemap.xml`, `robots.txt`, Open Graph.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
npm start
```

## Admin setup (first run — no hardcoded password)

1. Go to http://localhost:3000/admin/setup
2. Create your admin email + a strong password (min 8 chars). The password is stored only as a bcrypt hash in `data/db.json` (gitignored).
3. Log in at http://localhost:3000/admin/login — session is a random token in an httpOnly cookie, 7 days.

If an admin already exists, `/admin/setup` refuses to create a second one.

## Supabase admin auth (v4 — required on Vercel)

Local dev works with the JSON store, but on Vercel the local file/in-memory
store does not persist admin accounts or sessions across serverless
instances, so `/admin/setup` creates an account that `/admin/login` then
cannot see. Supabase fixes this: when the env vars below are set, admin
accounts and sessions live in Postgres (`public.admin_accounts` /
`public.admin_sessions`) and work on every instance. When they are NOT set,
the app keeps the local behaviour exactly as in v3.

1. Create a free project at supabase.com. In the SQL Editor run
   `supabase/admin-auth.sql` (creates the two admin tables; RLS is on with
   no public policies, so `password_hash` is never readable from the browser).
   Optionally also run `supabase/schema.sql` for the content tables.
2. Set these env vars (in Vercel: Project → Settings → Environment Variables;
   locally in `.env.local` — never commit them):
   - `NEXT_PUBLIC_SUPABASE_URL` (or `SUPABASE_URL`) — the project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — the service_role key. Server-side only,
     never exposed to the client, never hardcoded, never committed.
3. Redeploy (or restart locally). Then visit `/admin/setup` once to create
   the admin account — it is stored in Supabase, and `/admin/login` works
   from any instance. If an admin already exists, setup refuses a second one.

Note: an admin created in local mode does NOT carry over to Supabase mode —
create it again via `/admin/setup` after connecting.

## Contact messages + email notification (v6)

When Supabase is configured (same env vars as above), contact-form
messages are saved to `public.contact_messages` via the service_role
client, so they survive Vercel serverless instances, and Admin →
Messages reads them from the authenticated `/api/admin/messages`
endpoint. Mark read/unread and delete update the Supabase row too.
Without Supabase, messages keep using the local store. Either way,
`/api/content` no longer exposes messages or activity logs publicly.

One-time Supabase SQL (SQL Editor), after `supabase/schema.sql`:

```sql
GRANT ALL ON TABLE public.contact_messages TO service_role;
```

Email notification is optional and fail-safe — if sending fails, the
message is still saved. Set ONE provider (in Vercel env vars, never
committed):

- `CONTACT_NOTIFY_EMAIL` — recipient (default `ashik.rpir1@gmail.com`)
- Resend: `RESEND_API_KEY`, `RESEND_FROM` (default `onboarding@resend.dev`)
- Or SMTP: `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT`
  (default `465`), `SMTP_USER`, `SMTP_PASS` — for Gmail this must be an
  **app password** (Google Account → Security → App passwords), never
  your real Gmail password.

The email subject is `New portfolio message: {subject or name}`, with
Reply-To set to the sender, so you can reply directly from your inbox.

## Theme / design customization (v7)

Admin → **Theme** changes the whole public site design without code:

- **8 presets** — Midnight Blue (default, the original look), Emerald
  Night, Royal Purple, Sunset Warm, Ocean Teal, Rose Pink, Golden
  Dark, Clean Light (light mode).
- **Template style** — Modern Glass (blurred cards), Classic Solid
  (solid cards + shadow), Minimal Flat (transparent, thin borders).
- **Dark / Light mode**, **custom colors** (primary, secondary,
  accent, background, card/surface, text, muted — color picker + hex),
  **font** (Inter, Poppins, Roboto, Montserrat, Hind Siliguri,
  Playfair Display, loaded from Google Fonts), and **card corner
  radius** (0–32px), with a live preview before saving.

How it works: the saved theme becomes CSS variables on `<body>`
(`lib/theme.ts` → `app/layout.tsx`), and Tailwind colors
(`primary`/`secondary`/`accent`/`darkBg`) read those variables, so
every section recolors at once. Values are validated server-side
(hex colors, font/template/mode whitelists, radius clamp) in
`sanitizeTheme`.

Persistence: when Supabase is configured, the theme is stored in
`public.site_theme` (one JSON row) via the service_role client, so it
survives Vercel serverless instances. One-time SQL (SQL Editor):

```sql
-- or simply run the whole file: supabase/theme.sql
create table if not exists public.site_theme (
  id int primary key check (id = 1),
  theme jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_theme enable row level security;
GRANT ALL ON TABLE public.site_theme TO service_role;
NOTIFY pgrst, 'reload schema';
```

Without that table/grant, saving from Admin → Theme returns a clear
error (nothing is silently lost). Without Supabase at all, the theme
falls back to the local store (`db.theme` in `data/db.json`).

## Admin content persistence (v9 — required on Vercel)

Before v9, admin edits (adding a Certification, editing Services,
Profile, Settings, ...) were saved to the local file/in-memory store,
which is read-only and per-instance on Vercel — so additions
disappeared. Also, "+ Add new" opened an empty form with no fields.

v9 fixes both:

- All admin-editable content (profile, hero, about, services, skills,
  experiences, education, projects, certifications, testimonials,
  whyHire, socialLinks, navItems, settings, media metadata) is stored
  as one JSON row in `public.site_content` via the service_role
  client (`lib/contentServer.ts`). Homepage, `/api/content`, admin
  items/save/upload/export all read/write through it. Theme stays in
  `site_theme`, messages in `contact_messages`, auth in
  `admin_accounts`/`admin_sessions`.
- First save is safe: reading starts from seed + local `db.json`
  content, so the first admin edit writes the full current content
  plus the change — nothing existing is lost.
- "+ Add new" now starts from per-collection default fields, and the
  server defaults `sortOrder` (max+1), `visible: true` and, for
  projects, `published: true`, so new items show on the public site.
- Media uploads go to the public Supabase Storage bucket `media`
  when Supabase is configured (local `public/uploads/` otherwise);
  the returned URL is stored in the media metadata.
- Concurrent edits are last-write-wins (single admin — fine).

One-time SQL (SQL Editor) — or run the whole file
`supabase/content.sql`:

```sql
create table if not exists public.site_content (
  id int primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
GRANT ALL ON TABLE public.site_content TO service_role;
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;
NOTIFY pgrst, 'reload schema';
```

Without that table/grant, admin content saves return a clear 500
error (nothing is silently lost or falsely reported saved). Without
Supabase at all, content falls back to the local store
(`data/db.json`), which is fine for local development only.

## Deploy to Vercel (free tier, needs your login)

1. Push this folder to GitHub (do not commit `.env.local` or `data/db.json`).
2. In Vercel: Import Project → select the repo → framework Next.js → Deploy.
3. Add env vars in Vercel if using Supabase (same keys as `.env.local`).
4. After deploy, visit `<your-app>.vercel.app/admin/setup` to create the admin account.

## Backup / export

- Admin → Backup/Export → Download JSON: exports the whole `data/db.json`.
- Media: back up `public/uploads/` (or the Supabase `media` bucket once connected).
- Recovery: restore `data/db.json` + `public/uploads/`, restart the app.

## Notes / limitations

- Old site said "15% client satisfaction" — treated as a data error; seed uses **98%**. Confirm the real figure in Admin → About.
- Certifications are intentionally empty until Ashikur adds real ones in Admin.
- Contact form email notification is optional (v6): set Resend or SMTP env vars above to get new messages by email; without them, messages are stored and shown in the admin inbox only.
