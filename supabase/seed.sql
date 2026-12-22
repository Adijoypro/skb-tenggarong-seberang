-- ============================================================
-- SKB TENGGARONG SEBERANG — DATA AWAL BERSIH (TANPA DATA DUMMY)
-- Jalankan SEKALI di Supabase SQL Editor SETELAH menjalankan schema.sql.
-- Tidak menyertakan pendaftar PPDB palsu, siswa palsu, pesan palsu,
-- maupun data kontak/NIP instruktur fiktif.
-- ============================================================

-- 1. Pengaturan Awal Instansi
insert into public.site_settings (id, data)
values (
  1,
  '{
    "schoolName": "SKB Tenggarong Seberang",
    "shortName": "SKB Kukar",
    "tagline": "Pusat Pendidikan Nonformal, Kesetaraan, dan Pelatihan Vokasi Kabupaten Kutai Kartanegara",
    "accreditation": "Akreditasi A",
    "npsn": "",
    "history": "Didirikan pada tahun 2005, Sanggar Kegiatan Belajar (SKB) Tenggarong Seberang lahir dari komitmen pemerintah daerah menyediakan akses pendidikan berkualitas bagi seluruh lapisan masyarakat, terutama warga yang belum menuntaskan pendidikan formal maupun membutuhkan peningkatan keterampilan kerja.\n\nKini SKB Tenggarong Seberang berkembang menjadi pusat belajar terintegrasi yang menyelenggarakan Pendidikan Kesetaraan (Paket A, B, C), PAUD Terpadu, Taman Bacaan Masyarakat (TBM), serta beragam kursus vokasi terapan.",
    "vision": "Menjadi pusat pendidikan nonformal unggulan yang mencetak sumber daya manusia mandiri, terampil, dan berakhlak mulia untuk mendukung pembangunan Kutai Kartanegara.",
    "missions": [
      "Menyelenggarakan program pendidikan kesetaraan (Paket A, B, C) yang bermutu dan inklusif.",
      "Menyediakan pelatihan kecakapan hidup (life skills) dan vokasi yang relevan dengan dunia kerja & UMKM.",
      "Mengembangkan layanan PAUD Terpadu serta budaya literasi melalui Taman Bacaan Masyarakat."
    ],
    "headmasterName": "Siti Ani''mah, S.Pd",
    "headmasterTitle": "Kepala SKB Tenggarong Seberang",
    "headmasterQuote": "Pendidikan sepanjang hayat adalah kunci kemandirian, martabat, dan perubahan nyata di tengah masyarakat.",
    "headmasterWelcome": "Selamat datang di portal resmi Sanggar Kegiatan Belajar (SKB) Tenggarong Seberang. Kami berkomitmen menghadirkan layanan pendidikan kesetaraan, kursus keterampilan vokasi, PAUD terpadu, serta literasi masyarakat yang gratis, terbuka, dan relevan dengan kebutuhan dunia kerja maupun wirausaha di Kutai Kartanegara.",
    "academicYear": "2026/2027",
    "ppdbOpen": true,
    "ppdbPeriod": "Gelombang I: Januari – Juli 2026",
    "ppdbAnnouncement": "PPDB TA 2026/2027 Resmi Dibuka — Program Kesetaraan Paket A/B/C & Kursus Vokasi Gratis (APBD/APBN).",
    "address": "Jln. Kauman No. 1, Desa Bukit Raya, Kec. Tenggarong Seberang, Kab. Kutai Kartanegara, Kalimantan Timur",
    "phone": "+62 812-3456-7890",
    "whatsapp": "6281234567890",
    "email": "info@skbtenggarongseberang.sch.id",
    "operatingHours": "Senin – Jumat, 08.00 – 15.30 WITA (Sabtu & Minggu Tutup)",
    "mapsEmbedUrl": "https://maps.google.com/maps?q=-0.4171808,117.0677715&hl=id&z=17&output=embed",
    "mapsLink": "https://www.google.com/maps/search/?api=1&query=-0.4171808,117.0677715",
    "instagramUrl": "",
    "facebookUrl": "",
    "youtubeUrl": "",
    "profileVideoYoutubeId": "",
    "foundedYear": 2005,
    "activeLearnersCount": 520,
    "defaultTheme": "flagship"
  }'::jsonb
)
on conflict (id) do nothing;

-- 2. Katalog Program Belajar (enrolled_count dimulai dari 0)
insert into public.programs (
  slug, title, category, short_desc, description, duration, schedule,
  quota, enrolled_count, fee_label, certificate_label, requirements,
  curriculum_highlights, image_url, is_open, featured
)
values
  (
    'pendidikan-kesetaraan-paket-a-b-c',
    'Pendidikan Kesetaraan (Paket A, B & C)',
    'kesetaraan',
    'Layanan pendidikan setara SD, SMP, dan SMA dengan jadwal fleksibel dan ijazah resmi diakui Kemendikdasmen.',
    'Program Pendidikan Kesetaraan dirancang bagi masyarakat usia sekolah maupun dewasa yang belum menyelesaikan jenjang SD (Paket A), SMP (Paket B), atau SMA (Paket C). Pembelajaran dilaksanakan dengan kurikulum nasional adaptif, pendampingan modul mandiri, serta ujian resmi untuk memperoleh ijazah yang sah untuk melanjutkan kuliah maupun melamar kerja.',
    'Mengikuti kalender akademik (per jenjang)',
    'Senin – Kamis (Pagi / Sore fleksibel)',
    120, 0,
    'Gratis (Dibiayai APBD/APBN)',
    'Ijazah Resmi Setara SD / SMP / SMA',
    '["Fotokopi KTP / Kartu Keluarga (2 lembar)","Fotokopi Ijazah terakhir atau rapor pindahan","Pas foto latar merah ukuran 3×4 (3 lembar)","Mengisi formulir pendaftaran online / sekretariat"]'::jsonb,
    '["Kurikulum Merdeka Kesetaraan terakreditasi","Pendampingan tatap muka, tutorial, dan belajar mandiri","Integrasi kelas kecakapan hidup (life skills)","Simulasi Asesmen Nasional & Uji Kesetaraan"]'::jsonb,
    '/assets/herodepan.webp', true, true
  ),
  (
    'kursus-komputer-dan-tik',
    'Kursus Komputer & Literasi Digital',
    'vokasi',
    'Pelatihan intensif administrasi perkantoran, desain grafis, dan keterampilan digital siap kerja.',
    'Program pelatihan vokasi berbasis 80% praktik langsung di Laboratorium Komputer SKB. Peserta dilatih menguasai pengolahan dokumen perkantoran (Word, Excel, PowerPoint), desain grafis dasar untuk UMKM, pengelolaan arsip digital, hingga etika kerja berbasis teknologi informasi.',
    '3 – 4 Bulan (1 Batch)',
    'Senin, Rabu & Jumat • 09.00 – 12.00 WITA',
    30, 0,
    'Gratis (Dibiayai APBD)',
    'Sertifikat Kompetensi Pelatihan',
    '["Fotokopi KTP / Kartu Pelajar (1 lembar)","Fotokopi Ijazah terakhir","Pas foto ukuran 3×4 (2 lembar)","Berkomitmen mengikuti pelatihan hingga tuntas"]'::jsonb,
    '["Microsoft Office & Google Workspace untuk Perkantoran","Pengolahan Data & Laporan Spreadsheet","Desain Grafis Promosi Digital (Canva & Dasar Vektor)","Uji Kompetensi & Simulasi Proyek Nyata"]'::jsonb,
    '/assets/pelatihankomputer.webp', true, true
  ),
  (
    'kursus-menjahit-dan-tata-busana',
    'Kursus Menjahit & Tata Busana',
    'vokasi',
    'Belajar dari nol mulai pengukuran, pembuatan pola presisi, hingga produksi busana siap jual.',
    'Pelatihan keterampilan tata busana yang membekali warga belajar dengan kemampuan teknis menjahit, membaca dan menggambar pola, pengoperasian mesin jahit industri & obras, serta kalkulasi harga jual bagi calon pelaku usaha konveksi rumahan.',
    '4 – 6 Bulan',
    'Selasa & Kamis • 09.00 – 13.00 WITA',
    25, 0,
    'Gratis (Dibiayai APBD)',
    'Sertifikat Keterampilan Tata Busana',
    '["Fotokopi KTP / KK (1 lembar)","Pas foto ukuran 3×4 (2 lembar)","Minat tinggi di bidang busana & wirausaha"]'::jsonb,
    '["Pengenalan mesin jahit, obras, dan keselamatan kerja","Teknik ukur badan & konstruksi pola dasar","Praktik jahit busana harian, kemeja, dan kebaya dasar","Manajemen usaha jahit rumahan & pemasaran lokal"]'::jsonb,
    '/assets/hero.jpeg', true, true
  ),
  (
    'kursus-tata-boga-dan-kuliner',
    'Kursus Tata Boga & Pastry UMKM',
    'vokasi',
    'Keterampilan memasak kuliner Nusantara, kue kering/bakery, higienitas dapur, dan manajemen katering.',
    'Program pelatihan kuliner praktis yang menggabungkan teknik pengolahan masakan Nusantara, roti dan pastry modern, pengemasan higienis (food safety), hingga penghitungan HPP untuk merintis bisnis kuliner mandiri.',
    '3 – 4 Bulan',
    'Senin & Rabu • 13.00 – 16.00 WITA',
    25, 0,
    'Gratis (Dibiayai APBD)',
    'Sertifikat Pelatihan Tata Boga',
    '["Fotokopi KTP / KK (1 lembar)","Pas foto ukuran 3×4 (2 lembar)","Sehat jasmani dan siap praktik dapur"]'::jsonb,
    '["Sanitasi dapur & manajemen bahan pangan","Praktik aneka kue basah, roti, dan pastry","Olahan masakan Nusantara & menu katering","Pengemasan produk, foto menu, & perhitungan modal"]'::jsonb,
    '/assets/herodepan.webp', true, false
  ),
  (
    'paud-terpadu-skb',
    'PAUD Terpadu SKB',
    'paud',
    'Pendidikan anak usia dini berbasis bermain yang ramah anak untuk menumbuhkan karakter dan motorik.',
    'Layanan PAUD Terpadu SKB Tenggarong Seberang mendampingi tumbuh kembang anak usia 3–6 tahun secara holistik meliputi aspek nilai agama & budi pekerti, motorik halus-kasar, sosial-emosional, bahasa, dan kesiapan masuk sekolah dasar.',
    '1 – 2 Tahun Ajaran',
    'Senin – Jumat • 08.00 – 10.30 WITA',
    40, 0,
    'Terjangkau / Dukungan BOP PAUD',
    'Surat Tanda Serta Belajar (STSB) PAUD',
    '["Usia anak 3 – 6 tahun","Fotokopi Akta Kelahiran anak","Fotokopi Kartu Keluarga & KTP orang tua"]'::jsonb,
    '["Pembelajaran bermain sambil belajar yang menyenangkan","Pengembangan motorik, seni, dan literasi dini","Pemantauan tumbuh kembang berkala","Keterlibatan aktif kelas parenting orang tua"]'::jsonb,
    '/assets/hero.jpeg', true, true
  ),
  (
    'taman-bacaan-masyarakat-tbm',
    'Taman Bacaan Masyarakat (TBM)',
    'literasi',
    'Ruang literasi terbuka, peminjaman buku gratis, dan klub baca kreatif untuk anak hingga dewasa.',
    'Taman Bacaan Masyarakat SKB hadir sebagai pusat literasi komunitas di Desa Bukit Raya dan sekitarnya. Menyediakan ratusan koleksi buku pelajaran, bacaan anak, buku keterampilan wirausaha, serta agenda bedah buku dan kelas mendongeng rutin.',
    'Terbuka sepanjang tahun',
    'Senin – Jumat • 08.30 – 15.00 WITA',
    200, 0,
    'Gratis untuk Umum',
    'Kartu Anggota TBM SKB',
    '["Terbuka untuk pelajar, warga belajar, dan masyarakat umum","Membawa identitas (KTP / Kartu Pelajar) untuk kartu peminjaman"]'::jsonb,
    '["Peminjaman buku gratis berbagai kategori","Program \"Baca Seru\" akhir pekan untuk anak-anak","Akses pojok literasi digital & referensi belajar","Pojok diskusi & pelatihan menulis kreatif"]'::jsonb,
    '/assets/pelatihankomputer.webp', true, true
  )
on conflict (slug) do nothing;

-- 3. Pengumuman & Artikel Pembuka
insert into public.news_posts (
  slug, title, excerpt, content, category, cover_image, author, status, featured
)
values
  (
    'pendaftaran-ppdb-ta-2026-2027-resmi-dibuka',
    'Pendaftaran PPDB SKB Tenggarong Seberang TA 2026/2027 Resmi Dibuka',
    'SKB Tenggarong Seberang membuka pendaftaran warga belajar baru untuk Kesetaraan Paket A, B, C, PAUD Terpadu, serta Kursus Vokasi Komputer, Menjahit, dan Tata Boga.',
    E'Sanggar Kegiatan Belajar (SKB) Tenggarong Seberang secara resmi membuka Penerimaan Peserta Didik Baru (PPDB) untuk Tahun Ajaran 2026/2027.\n\nSeluruh masyarakat di wilayah Tenggarong Seberang dan Kabupaten Kutai Kartanegara yang ingin melanjutkan pendidikan kesetaraan maupun meningkatkan keahlian vokasi kini dapat mendaftar secara daring langsung melalui portal resmi ini.\n\nProgram yang dibuka pada Gelombang I meliputi Pendidikan Kesetaraan Paket A (setara SD), Paket B (setara SMP), Paket C (setara SMA), PAUD Terpadu, serta kursus keterampilan Komputer & Literasi Digital, Menjahit, dan Tata Boga.\n\nSetelah mengisi formulir pendaftaran online, calon warga belajar akan langsung memperoleh Nomor Registrasi yang dapat digunakan untuk memantau status verifikasi berkas secara transparan di halaman Cek Status.',
    'Pengumuman',
    '/assets/herodepan.webp',
    'Tim Admisi SKB',
    'published',
    true
  ),
  (
    'batch-baru-kursus-komputer-literasi-digital-2026',
    'Batch Baru Kursus Komputer & Literasi Digital Siap Dimulai',
    'Pelatihan praktik perkantoran modern dan desain promosi UMKM kembali dibuka dengan kuota 30 peserta di Lab Komputer SKB.',
    E'Menjawab tingginya kebutuhan tenaga administrasi dan pelaku usaha melek digital, SKB Tenggarong Seberang kembali membuka kelas baru Kursus Komputer & Literasi Digital.\n\nPelatihan berfokus pada 80% praktik menggunakan perangkat laboratorium komputer. Peserta akan mempelajari penyusunan dokumen dinas/perusahaan, pengelolaan data spreadsheet, hingga pembuatan konten promosi visual.\n\nPeserta yang menyelesaikan program dan lulus uji praktik akan menerima Sertifikat Kompetensi resmi dari SKB Tenggarong Seberang.',
    'Pelatihan',
    '/assets/pelatihankomputer.webp',
    'Humas SKB',
    'published',
    false
  )
on conflict (slug) do nothing;

-- 4. Galeri Foto Asli SKB
insert into public.gallery_items (title, category, image_url, caption, event_date)
select * from (values
  ('Gedung Utama SKB Tenggarong Seberang', 'Fasilitas', '/assets/herodepan.webp', 'Lingkungan belajar yang asri dan nyaman di Desa Bukit Raya, Tenggarong Seberang.', date '2026-02-10'),
  ('Praktik Pelatihan Komputer & TIK', 'Pelatihan', '/assets/pelatihankomputer.webp', 'Warga belajar mengikuti sesi praktik pengolahan dokumen di Laboratorium Komputer SKB.', date '2026-03-14'),
  ('Kebersamaan Tim Pendidik & Tenaga Kependidikan', 'Kegiatan', '/assets/hero.jpeg', 'Pamong belajar, tutor, dan staf SKB Tenggarong Seberang siap melayani masyarakat.', date '2026-03-28'),
  ('Sambutan & Pembinaan Kepala SKB', 'Kegiatan', '/assets/kepsek.webp', 'Kepala SKB Tenggarong Seberang, Ibu Siti Ani''mah, S.Pd, mendorong layanan pendidikan inklusif.', date '2026-04-05')
) as v(title, category, image_url, caption, event_date)
where not exists (select 1 from public.gallery_items limit 1);

-- 5. Pimpinan SKB (tanpa NIP/HP contoh; daftar pamong lain bisa ditambahkan lewat /admin)
insert into public.instructors (name, role, specialization, nip_or_id, phone, email, status, bio, photo_url)
select
  'Siti Ani''mah, S.Pd',
  'Kepala SKB',
  'Manajemen Pendidikan Nonformal',
  '-',
  '-',
  '',
  'aktif',
  'Memimpin pengembangan program kesetaraan, vokasi, dan kemitraan pendidikan masyarakat di Tenggarong Seberang.',
  '/assets/kepsek.webp'
where not exists (select 1 from public.instructors limit 1);

-- 6. Kalender Akademik
insert into public.calendar_events (title, date_range, description, status, sort_order)
select * from (values
  ('Pendaftaran PPDB Gelombang I', 'Januari – Juli 2026', 'Penerimaan warga belajar baru program Kesetaraan (Paket A/B/C), PAUD, dan Kursus Vokasi.', 'ongoing', 1),
  ('Masa Pengenalan Lingkungan Belajar', 'Juli 2026', 'Orientasi jadwal, modul pembelajaran, dan perkenalan pamong belajar serta instruktur.', 'upcoming', 2),
  ('Uji Kompetensi & Evaluasi Tengah Semester', 'September – Oktober 2026', 'Evaluasi capaian praktik vokasi dan ujian tengah semester pendidikan kesetaraan.', 'upcoming', 3),
  ('Penilaian Akhir Semester & Sertifikasi', 'Desember 2026', 'Ujian akhir semester, penyerahan laporan hasil belajar, dan sertifikat kompetensi lulusan.', 'upcoming', 4)
) as v(title, date_range, description, status, sort_order)
where not exists (select 1 from public.calendar_events limit 1);

-- 7. Pertanyaan Umum (FAQ)
insert into public.faq_items (question, answer, sort_order)
select * from (values
  ('Apa saja persyaratan umum untuk mendaftar di SKB Tenggarong Seberang?', 'Persyaratan umum meliputi fotokopi KTP atau Kartu Keluarga, ijazah terakhir (untuk kesetaraan/vokasi), pas foto 3×4 sebanyak 3 lembar, serta mengisi formulir pendaftaran online melalui halaman PPDB.', 1),
  ('Apakah program pelatihan dan kesetaraan dikenakan biaya?', 'Tidak. Program Pendidikan Kesetaraan (Paket A/B/C) dan Kursus Pelatihan Vokasi di SKB Tenggarong Seberang diselenggarakan gratis bagi masyarakat karena didukung anggaran pemerintah (APBD/APBN).', 2),
  ('Apakah ijazah Paket A, B, dan C diakui secara resmi oleh negara?', 'Ya. Ijazah Pendidikan Kesetaraan diterbitkan resmi sesuai standar Kementerian Pendidikan dan memiliki hak yang setara dengan ijazah SD, SMP, maupun SMA untuk melamar kerja, mendaftar CPNS/TNI/Polri, atau melanjutkan ke perguruan tinggi.', 3),
  ('Bagaimana cara mengetahui status pendaftaran PPDB setelah mendaftar online?', 'Setelah mengirim formulir di halaman PPDB, Anda akan langsung mendapat Nomor Registrasi (misal PPDB-2026-0001). Masukkan kode tersebut atau NIK di halaman Cek Status untuk melihat perkembangan verifikasi secara real-time.', 4),
  ('Apakah warga yang sudah bekerja bisa ikut belajar di SKB?', 'Bisa. Jadwal pembelajaran di SKB dirancang fleksibel dengan kombinasi tatap muka, tutorial sore, dan penugasan modul mandiri sehingga tetap ramah bagi pekerja maupun ibu rumah tangga.', 5)
) as v(question, answer, sort_order)
where not exists (select 1 from public.faq_items limit 1);

-- 8. Pusat Unduhan Dokumen Publik
insert into public.public_documents (title, category, description, file_url, file_size, published)
select * from (values
  ('Brosur Resmi PPDB SKB TA 2026/2027', 'Brosur PPDB', 'Ringkasan 7 program aktif (Paket A/B/C, Komputer, Menjahit, Tata Boga, PAUD, TBM, Pendidikan Inklusi), biaya gratis APBD/APBN, serta QR Code daftar online.', '/docs/brosur-ppdb-skb-2026-2027.pdf', '407 KB • PDF', true),
  ('Formulir Pendaftaran PPDB Offline (Siap Cetak A4)', 'Formulir', 'Formulir cetak resmi ber-kop SPNF SKB Tenggarong Seberang bagi warga belajar yang ingin mendaftar langsung di sekretariat.', '/docs/formulir-ppdb-offline-skb.pdf', '138 KB • PDF', true),
  ('Panduan Syarat Berkas & Alur PPDB Online', 'Panduan', 'Daftar persyaratan berkas lengkap untuk setiap program, panduan upload dokumen digital, dan cara cek status menggunakan QR Code.', '/docs/panduan-syarat-ppdb-skb.pdf', '131 KB • PDF', true),
  ('Kalender Akademik & Jadwal Layanan TA 2026/2027', 'Kalender & Jadwal', 'Jadwal agenda akademik tahun berjalan, jadwal kelas mingguan seluruh program, kuota peserta, dan jam layanan sekretariat SKB.', '/docs/kalender-akademik-skb-2026-2027.pdf', '130 KB • PDF', true)
) as v(title, category, description, file_url, file_size, published)
where not exists (select 1 from public.public_documents limit 1);
