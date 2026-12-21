-- ============================================================
-- MIGRASI PRIORITAS 1 & 2 — SKB TENGGARONG SEBERANG
-- Aman dijalankan berulang kali di Supabase SQL Editor.
-- ============================================================

-- 1. Tambah kolom lampiran berkas opsional pada PPDB
alter table public.ppdb_registrations
  add column if not exists attachment_url text default '',
  add column if not exists attachment_name text default '';

create index if not exists idx_ppdb_nik_program
  on public.ppdb_registrations(nik, program_id);

-- 2. Tabel Pusat Unduhan Dokumen Publik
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

-- 3. Tabel Testimoni Alumni & Warga Belajar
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

-- 4. RLS & Kebijakan Akses Publik (Read-only)
alter table public.public_documents enable row level security;
alter table public.testimonials enable row level security;

drop policy if exists "Public read published documents" on public.public_documents;
create policy "Public read published documents"
  on public.public_documents for select using (published = true);

drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials"
  on public.testimonials for select using (published = true);

-- 5. Hak akses service_role (API Server) & anon/authenticated
grant all privileges on table public.public_documents, public.testimonials to service_role;
grant select on table public.public_documents, public.testimonials to anon, authenticated;
