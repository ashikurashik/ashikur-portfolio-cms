-- Personal Portfolio CMS — Supabase / PostgreSQL schema
-- Run in Supabase SQL Editor. No secrets in this file.
-- RLS: public read for published content, writes restricted to authenticated admins.
-- NOTE: the local app runs WITHOUT Supabase (JSON store). Apply this only when you connect Supabase.

create extension if not exists "pgcrypto";

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null, title text not null, email text not null, phone text,
  location text, photo_url text, resume_url text, bio text, objective text,
  available boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- hero_content ----------
create table if not exists public.hero_content (
  id uuid primary key default gen_random_uuid(), profile_id uuid references public.profiles(id) on delete cascade,
  badge text, tagline text, typed_lines text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- about_content ----------
create table if not exists public.about_content (
  id uuid primary key default gen_random_uuid(), profile_id uuid references public.profiles(id) on delete cascade,
  heading text, text text, focus_areas text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- services ----------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(), title text not null, icon text, description text,
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- skills ----------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(), name text not null, category text, percentage int not null default 0 check (percentage between 0 and 100),
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- experiences ----------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(), company text not null, job_title text not null,
  start_date text, end_date text, is_current boolean not null default false, description text,
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- education ----------
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(), institution text not null, degree text, subject text,
  passing_year text, description text, sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- projects ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(), title text not null, description text, category text,
  technologies text[] not null default '{}', image_url text, live_url text, github_url text,
  featured boolean not null default false, published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- project_images ----------
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
  image_url text not null, alt_text text, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
-- ---------- certifications (empty seed — do not invent certificates) ----------
create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(), name text not null, organization text, issue_date date,
  credential_id text, image_url text, verify_url text, sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- testimonials ----------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(), name text not null, designation text, photo_url text,
  review text not null, rating int not null default 5 check (rating between 1 and 5),
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- contact_messages ----------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(), name text not null, email text not null, phone text,
  subject text, message text not null, is_read boolean not null default false,
  created_at timestamptz not null default now()
);
-- ---------- social_links ----------
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(), platform text not null, url text not null, icon text,
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- navigation_items ----------
create table if not exists public.navigation_items (
  id uuid primary key default gen_random_uuid(), label text not null, href text not null,
  sort_order int not null default 0, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- website_settings ----------
create table if not exists public.website_settings (
  id uuid primary key default gen_random_uuid(), site_name text, seo_title text, seo_description text,
  og_image text, primary_color text, secondary_color text, accent_color text, footer_text text, map_embed text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- ---------- media_library ----------
create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(), name text not null, url text not null, file_type text,
  file_size int, created_at timestamptz not null default now()
);
-- ---------- admin_activity_logs ----------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(), admin_email text, action text not null, detail text,
  created_at timestamptz not null default now()
);

-- ---------- indexes ----------
create index if not exists idx_services_order on public.services(sort_order);
create index if not exists idx_skills_order on public.skills(sort_order);
create index if not exists idx_projects_featured on public.projects(featured, published);
create index if not exists idx_projects_order on public.projects(sort_order);
create index if not exists idx_messages_read on public.contact_messages(is_read, created_at desc);
create index if not exists idx_project_images_project on public.project_images(project_id);

-- ---------- updated_at triggers ----------
do $$ declare t text; begin
  foreach t in array['profiles','hero_content','about_content','services','skills','experiences','education','projects','certifications','testimonials','social_links','navigation_items','website_settings'] loop
    execute format('drop trigger if exists trg_%s_updated on public.%s', t, t);
    execute format('create trigger trg_%s_updated before update on public.%s for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.hero_content enable row level security;
alter table public.about_content enable row level security;
alter table public.services enable row level security;
alter table public.skills enable row level security;
alter table public.experiences enable row level security;
alter table public.education enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.certifications enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.social_links enable row level security;
alter table public.navigation_items enable row level security;
alter table public.website_settings enable row level security;
alter table public.media_library enable row level security;
alter table public.admin_activity_logs enable row level security;

-- Public read for content tables; contact_messages and logs are NOT publicly readable.
-- Writes: authenticated users only (use Supabase Auth + an admin role check in the app).
do $$ declare t text; begin
  foreach t in array['profiles','hero_content','about_content','services','skills','experiences','education','projects','project_images','certifications','testimonials','social_links','navigation_items','website_settings','media_library'] loop
    execute format('drop policy if exists "public read" on public.%s', t);
    execute format('create policy "public read" on public.%s for select using (true)', t);
    execute format('drop policy if exists "admin write" on public.%s', t);
    execute format('create policy "admin write" on public.%s for all using (auth.role() = %L) with check (auth.role() = %L)', t, 'authenticated', 'authenticated');
  end loop;
end $$;
drop policy if exists "admin only" on public.contact_messages;
create policy "admin only" on public.contact_messages for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "admin only" on public.admin_activity_logs;
create policy "admin only" on public.admin_activity_logs for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ---------- storage (run after creating a bucket named "media" in Supabase Storage) ----------
-- insert into storage.buckets (id, name, public) values ('media','media', true) on conflict do nothing;
-- create policy "public read media" on storage.objects for select using (bucket_id = 'media');
-- create policy "admin upload media" on storage.objects for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');

-- ---------- seed (matches the local JSON seed) ----------
insert into public.profiles (name, title, email, phone, location, photo_url, resume_url, bio, available) values
('Md. Ashikur Rahman','IT Executive | System & Network Engineer | IT Support Specialist','ashik.rpir1@gmail.com','+8801586361746','216 Shamim Complex, Sataish Road, Gazipura, Tongi','https://i.ibb.co/JRCLnJmF/Pi7-passport.jpg','https://drive.google.com/file/d/1xec_NuJ4TGgVxlCMdtFhKl6wyi_qph3S/view?usp=sharing','IT Executive and System & Network Engineer specializing in Network Administration, Windows Server, IT Support, Active Directory, MikroTik, VPN, Routing & Switching, LAN/WAN, Cyber Security, Firewall, Office365, Virtualization, Remote Support.', true)
on conflict do nothing;

insert into public.services (title, icon, description, sort_order) values
('Network Design & Setup','network','Designing and implementing highly reliable, scalable enterprise LAN/WAN architecture, routing protocols, and switching solutions.',1),
('Server Administration','server','Comprehensive Windows Server management, Active Directory Domain Services, Domain Controllers, DNS, DHCP, and GPO policies.',2),
('Firewall & Security','shield','Advanced MikroTik firewall configurations, traffic bandwidth shaping, intrusion defense, and cyber security protocols.',3),
('VPN Deployment','lock','Configuring secure Site-to-Site and Client-to-Site encrypted VPN tunnels for seamless and safe remote workforce operations.',4),
('IT Support & Maintenance','headset','End-to-end on-site and remote technical support, hardware troubleshooting, printer integration, and IT infrastructure maintenance.',5),
('Virtualization & Cloud','cloud','Virtual server environment setup, Hyper-V configuration, and Office365 enterprise cloud service management.',6)
on conflict do nothing;

insert into public.testimonials (name, designation, review, rating, sort_order) values
('Engr. Rafiqul Islam','Senior IT Manager','Md. Ashikur Rahman''s network troubleshooting skills and MikroTik firewall configurations are top-notch. Highly reliable engineering expert.',5,1),
('Tanveer Ahmed','System Admin','His thorough attention to detail during Windows Server and Active Directory deployment helped streamline our operational security immensely.',5,2)
on conflict do nothing;

insert into public.social_links (platform, url, icon, sort_order) values
('GitHub','https://github.com/ashikurashik','github',1),
('LinkedIn','https://www.linkedin.com/in/ashikurashik1/','linkedin',2),
('Facebook','https://www.facebook.com/md.ashikur.rahman.509234','facebook',3),
('Telegram','https://t.me/MASHR20','telegram',4),
('WhatsApp','https://wa.me/8801586361746','whatsapp',5)
on conflict do nothing;
