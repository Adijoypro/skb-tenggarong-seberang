-- ============================================================
-- MIGRASI SPRINT 1 (LEVEL 2) — SKB TENGGARONG SEBERANG
-- Menambahkan kolom verifikasi sertifikat & tanggal lulus pada tabel students.
-- Aman dijalankan berulang kali di Supabase SQL Editor.
-- ============================================================

alter table public.students
  add column if not exists certificate_number text default '',
  add column if not exists graduation_date text default '';

create index if not exists idx_students_cert
  on public.students(certificate_number);
