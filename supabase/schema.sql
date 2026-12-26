-- ============================================================
-- SKB TENGGARONG SEBERANG — SUPABASE POSTGRESQL SCHEMA
-- Jalankan script ini di Supabase SQL Editor untuk produksi.
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Pengaturan Instansi (Single Row)
create table if not exists public.site_settings (
  id int primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Program Belajar & Pelatihan
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null check (category in ('kesetaraan', 'vokasi', 'paud', 'literasi')),
  short_desc text not null,
  description text not null,
  duration text not null,
  schedule text not null,
  quota int not null default 30,
  enrolled_count int not null default 0,
  fee_label text not null default 'Gratis (Dibiayai APBD/APBN)',
  certificate_label text not null default 'Sertifikat Resmi',
  requirements jsonb not null default '[]'::jsonb,
  curriculum_highlights jsonb not null default '[]'::jsonb,
  image_url text default '/assets/herodepan.webp',
  is_open boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Berita & Pengumuman
create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null,
  content text not null,
  category text not null check (category in ('Pengumuman', 'Akademik', 'Pelatihan', 'Prestasi', 'Kegiatan', 'TBM')),
  cover_image text default '/assets/herodepan.webp',
  author text not null default 'Humas SKB',
  status text not null default 'published' check (status in ('published', 'draft')),
  featured boolean not null default false,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Pendaftaran PPDB Online
create table if not exists public.ppdb_registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text unique not null,
  full_name text not null,
  nik text not null,
  birth_date date not null,
  gender text not null check (gender in ('L', 'P')),
  phone text not null,
  email text default '',
  address text not null,
  last_education text not null,
  program_id uuid references public.programs(id) on delete set null,
  program_title text not null,
  notes text default '',
  attachment_url text default '',
  attachment_name text default '',
  status text not null default 'pending' check (status in ('pending', 'revision', 'accepted', 'rejected')),
  admin_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Galeri Dokumentasi
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Pelatihan', 'Kegiatan', 'PAUD', 'TBM', 'Fasilitas')),
  image_url text not null,
  caption text default '',
  event_date date default current_date,
  created_at timestamptz not null default now()
);

-- 6. Pendidik, Pamong & Instruktur
create table if not exists public.instructors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  specialization text not null,
  nip_or_id text default '-',
  phone text default '-',
  email text default '',
  status text not null default 'aktif' check (status in ('aktif', 'cuti', 'nonaktif')),
  bio text default '',
  photo_url text default '',
  created_at timestamptz not null default now()
);

-- 7. Kotak Masuk Pesan Kontak
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text default '',
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'replied')),
  created_at timestamptz not null default now()
);

-- 8. Data Warga Belajar & Alumni
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  nis text unique not null,
  full_name text not null,
  nik text default '',
  gender text not null default 'L' check (gender in ('L', 'P')),
  phone text default '',
  program_id uuid references public.programs(id) on delete set null,
  program_title text not null,
  cohort_year text not null,
  status text not null default 'aktif' check (status in ('aktif', 'lulus', 'cuti', 'nonaktif')),
  certificate_number text default '',
  graduation_date text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Kalender Akademik
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date_range text not null,
  description text not null,
  status text not null default 'upcoming' check (status in ('past', 'ongoing', 'upcoming')),
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

-- 10. Pertanyaan Umum (FAQ)
create table if not exists public.faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

-- 11. Pusat Unduhan Dokumen Publik
create table if not exists public.public_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Brosur PPDB', 'Formulir', 'Kalender & Jadwal', 'Panduan', 'SK & Regulasi')),
  description text default '',
  file_url text not null,
  file_size text default '',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. Testimoni Alumni & Warga Belajar
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  program_name text not null,
  graduation_year text default '',
  quote text not null,
  photo_url text default '',
  featured boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Semua operasi tulis & data sensitif lewat Server API (service_role)
-- ============================================================
alter table public.site_settings enable row level security;
alter table public.programs enable row level security;
alter table public.news_posts enable row level security;
alter table public.ppdb_registrations enable row level security;
alter table public.students enable row level security;
alter table public.gallery_items enable row level security;
alter table public.instructors enable row level security;
alter table public.calendar_events enable row level security;
alter table public.faq_items enable row level security;
alter table public.contact_messages enable row level security;
alter table public.public_documents enable row level security;
alter table public.testimonials enable row level security;

-- Public read-only policies untuk konten publik (aman dijalankan berulang)
drop policy if exists "Public read settings" on public.site_settings;
create policy "Public read settings" on public.site_settings for select using (true);

drop policy if exists "Public read programs" on public.programs;
create policy "Public read programs" on public.programs for select using (true);

drop policy if exists "Public read published news" on public.news_posts;
create policy "Public read published news" on public.news_posts for select using (status = 'published');

drop policy if exists "Public read gallery" on public.gallery_items;
create policy "Public read gallery" on public.gallery_items for select using (true);

drop policy if exists "Public read active instructors" on public.instructors;
create policy "Public read active instructors" on public.instructors for select using (status = 'aktif');

drop policy if exists "Public read calendar" on public.calendar_events;
create policy "Public read calendar" on public.calendar_events for select using (true);

drop policy if exists "Public read faqs" on public.faq_items;
create policy "Public read faqs" on public.faq_items for select using (true);

drop policy if exists "Public read published documents" on public.public_documents;
create policy "Public read published documents" on public.public_documents for select using (published = true);

drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials" on public.testimonials for select using (published = true);

-- Index untuk performa query
create index if not exists idx_programs_slug on public.programs(slug);
create index if not exists idx_news_slug on public.news_posts(slug);
create index if not exists idx_ppdb_code on public.ppdb_registrations(registration_code);
create index if not exists idx_ppdb_nik on public.ppdb_registrations(nik);
create index if not exists idx_ppdb_nik_program on public.ppdb_registrations(nik, program_id);
create index if not exists idx_students_nis on public.students(nis);
create index if not exists idx_students_cert on public.students(certificate_number);

-- ============================================================
-- HAK AKSES SCHEMA & TABEL (Wajib untuk Supabase PostgreSQL terbaru)
-- ============================================================
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select on
  public.site_settings,
  public.programs,
  public.news_posts,
  public.gallery_items,
  public.instructors,
  public.calendar_events,
  public.faq_items,
  public.public_documents,
  public.testimonials
to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- ============================================================
-- STORAGE BUCKET UNTUK UPLOAD FOTO ADMIN (Galeri, Berita, Program, Pamong)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('skb-media', 'skb-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read skb-media" on storage.objects;
create policy "Public read skb-media"
  on storage.objects for select
  using (bucket_id = 'skb-media');
