# Portal Resmi SKB Tenggarong Seberang

Portal informasi dinamis, pendaftaran PPDB Online, cek status pendaftaran, dan Portal Admin MVP untuk **Sanggar Kegiatan Belajar (SKB) Tenggarong Seberang** — Kutai Kartanegara.

## Tech Stack
- **Framework**: Astro 5 (SSR + Islands Architecture — ringan & cepat)
- **Styling**: Tailwind CSS v4 (CSS-first `@theme` + Semantic Dark Mode Tokens)
- **Interaktif**: React 19 Islands + Lucide Icons
- **Validasi**: Zod
- **Database & Auth**: Dual-mode — otomatis menggunakan **Supabase (PostgreSQL + Auth)** bila `.env` diisi, atau **Local JSON DB (`data/skb-data.json`)** + signed `HttpOnly` cookie session untuk pengembangan lokal tanpa setup tambahan.

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Website berjalan di `http://localhost:4321`.

### Akses Portal Admin (Mode Lokal)
- URL: `/login` atau `/admin`
- Default email/username: `admin` (atau `admin@skbtenggarongseberang.sch.id`)
- Default password: `SkbAdmin#2026` *(dapat diubah melalui `.env`)*

## Menghubungkan ke Supabase (Produksi)
1. Buat project baru di Supabase.
2. Jalankan file [`supabase/schema.sql`](supabase/schema.sql) di **Supabase SQL Editor**.
3. Buat akun admin di menu **Authentication → Users**.
4. Salin `.env.example` menjadi `.env` lalu isi:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `AUTH_SESSION_SECRET` (acak minimal 32 karakter)
5. Restart server — portal otomatis beralih dari Local JSON DB ke Supabase PostgreSQL.

## Arsip Versi Lama
Seluruh file HTML/CSS/JS versi statis sebelumnya diamankan di folder `legacy-backup/`.
