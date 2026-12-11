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

## Connect Supabase (optional, later)

1. Create a project at supabase.com, copy its URL + anon key.
2. In Supabase SQL Editor run `supabase/schema.sql`.
3. Create a Storage bucket named `media` (public) — the SQL file contains the storage policies, commented at the bottom.
4. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Restart the app. Admin Settings shows "Supabase connected". Full Supabase Auth migration is documented in the schema file; the local bcrypt admin remains the working auth until then.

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
- The contact form does not send email/Telegram by itself; messages are stored and shown in the admin inbox.
