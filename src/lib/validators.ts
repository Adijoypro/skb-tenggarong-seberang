import { z } from 'zod';
import { normalizeThemeId } from './themes';

export const ppdbCreateSchema = z.object({
  fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(120),
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'NIK harus terdiri dari 16 digit angka'),
  birthDate: z.string().trim().min(4, 'Tanggal lahir wajib diisi'),
  gender: z.enum(['L', 'P']),
  phone: z
    .string()
    .trim()
    .min(9, 'Nomor WhatsApp minimal 9 digit')
    .max(20, 'Nomor WhatsApp maksimal 20 karakter'),
  email: z.string().trim().email('Format email tidak valid').or(z.literal('')).default(''),
  address: z.string().trim().min(8, 'Alamat lengkap minimal 8 karakter').max(300),
  lastEducation: z.string().trim().min(2, 'Pendidikan terakhir wajib dipilih').max(80),
  programId: z.string().trim().min(1, 'Program pilihan wajib dipilih'),
  notes: z.string().trim().max(500).optional().default(''),
  attachmentUrl: z.string().trim().max(500).optional().default(''),
  attachmentName: z.string().trim().max(160).optional().default(''),
});

export const ppdbStatusUpdateSchema = z.object({
  status: z.enum(['pending', 'revision', 'accepted', 'rejected']).optional(),
  adminNote: z.string().trim().max(500).optional(),
  fullName: z.string().trim().min(3).max(120).optional(),
  nik: z.string().trim().regex(/^\d{16}$/, 'NIK harus 16 digit angka').optional(),
  birthDate: z.string().trim().min(4).optional(),
  gender: z.enum(['L', 'P']).optional(),
  phone: z.string().trim().min(9).max(20).optional(),
  email: z.string().trim().email('Format email tidak valid').or(z.literal('')).optional(),
  address: z.string().trim().min(8).max(300).optional(),
  lastEducation: z.string().trim().min(2).max(80).optional(),
  programId: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(500).optional(),
  attachmentUrl: z.string().trim().max(500).optional(),
  attachmentName: z.string().trim().max(160).optional(),
});

export const studentUpsertSchema = z.object({
  nis: z.string().trim().min(2, 'NIS/Nomor Induk wajib diisi').max(40),
  fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(120),
  nik: z.string().trim().max(20).optional().default(''),
  gender: z.enum(['L', 'P']).default('L'),
  phone: z.string().trim().max(25).optional().default(''),
  programId: z.string().trim().optional().default(''),
  programTitle: z.string().trim().min(2, 'Program wajib diisi').max(140),
  cohortYear: z.string().trim().min(4, 'Tahun angkatan wajib diisi').max(10),
  status: z.enum(['aktif', 'lulus', 'cuti', 'nonaktif']).default('aktif'),
  certificateNumber: z.string().trim().max(80).optional().default(''),
  graduationDate: z.string().trim().max(30).optional().default(''),
  notes: z.string().trim().max(400).optional().default(''),
});

export const calendarUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Judul agenda minimal 3 karakter').max(150),
  dateRange: z.string().trim().min(3, 'Rentang tanggal wajib diisi').max(80),
  description: z.string().trim().min(5, 'Deskripsi minimal 5 karakter').max(400),
  status: z.enum(['past', 'ongoing', 'upcoming']).default('upcoming'),
  sortOrder: z.coerce.number().int().min(0).max(999).default(1),
});

export const faqUpsertSchema = z.object({
  question: z.string().trim().min(5, 'Pertanyaan minimal 5 karakter').max(260),
  answer: z.string().trim().min(10, 'Jawaban minimal 10 karakter').max(1500),
  sortOrder: z.coerce.number().int().min(0).max(999).default(1),
});

export const contactCreateSchema = z.object({
  name: z.string().trim().min(2, 'Nama wajib diisi').max(120),
  email: z.string().trim().email('Alamat email tidak valid'),
  phone: z.string().trim().max(25).optional().default(''),
  subject: z.string().trim().min(3, 'Subjek wajib dipilih/diisi').max(120),
  message: z.string().trim().min(10, 'Pesan minimal 10 karakter').max(2000),
});

export const newsUpsertSchema = z.object({
  title: z.string().trim().min(5, 'Judul minimal 5 karakter').max(180),
  slug: z.string().trim().max(200).optional(),
  excerpt: z.string().trim().min(10, 'Ringkasan minimal 10 karakter').max(400),
  content: z.string().trim().min(20, 'Isi berita minimal 20 karakter'),
  category: z.enum(['Pengumuman', 'Akademik', 'Pelatihan', 'Prestasi', 'Kegiatan', 'TBM']),
  coverImage: z.string().trim().optional().default('/assets/herodepan.webp'),
  author: z.string().trim().min(2).max(100).optional().default('Humas SKB'),
  status: z.enum(['published', 'draft']).default('published'),
  featured: z.boolean().default(false),
});

export const programUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Nama program minimal 3 karakter').max(120),
  slug: z.string().trim().max(150).optional(),
  category: z.enum(['kesetaraan', 'vokasi', 'paud', 'literasi']),
  shortDesc: z.string().trim().min(10).max(260),
  description: z.string().trim().min(20),
  duration: z.string().trim().min(2).max(80),
  schedule: z.string().trim().min(2).max(120),
  quota: z.coerce.number().int().min(1).max(1000),
  enrolledCount: z.coerce.number().int().min(0).max(1000).default(0),
  feeLabel: z.string().trim().min(2).max(120).default('Gratis (APBD/APBN)'),
  certificateLabel: z.string().trim().min(2).max(140).default('Sertifikat Resmi'),
  requirements: z.array(z.string().trim().min(1)).default([]),
  curriculumHighlights: z.array(z.string().trim().min(1)).default([]),
  imageUrl: z.string().trim().optional().default('/assets/pelatihankomputer.webp'),
  isOpen: z.boolean().default(true),
  featured: z.boolean().default(false),
});

export const instructorUpsertSchema = z.object({
  name: z.string().trim().min(3, 'Nama instruktur minimal 3 karakter').max(120),
  role: z.string().trim().min(2).max(100),
  specialization: z.string().trim().min(2).max(120),
  nipOrId: z.string().trim().max(40).optional().default('-'),
  phone: z.string().trim().max(30).optional().default('-'),
  email: z.string().trim().email('Email tidak valid').or(z.literal('')).optional().default(''),
  status: z.enum(['aktif', 'cuti', 'nonaktif']).default('aktif'),
  bio: z.string().trim().max(400).optional().default(''),
  photoUrl: z.string().trim().optional().default(''),
});

export const galleryUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Judul dokumentasi minimal 3 karakter').max(140),
  category: z.enum(['Pelatihan', 'Kegiatan', 'PAUD', 'TBM', 'Fasilitas']),
  imageUrl: z.string().trim().min(1, 'URL/path foto wajib diisi'),
  caption: z.string().trim().max(300).optional().default(''),
  eventDate: z.string().trim().optional().default(() => new Date().toISOString().slice(0, 10)),
});

export const galleryCreateSchema = galleryUpsertSchema;

export const documentUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Judul dokumen minimal 3 karakter').max(160),
  category: z.enum(['Brosur PPDB', 'Formulir', 'Kalender & Jadwal', 'Panduan', 'SK & Regulasi']),
  description: z.string().trim().max(400).optional().default(''),
  fileUrl: z.string().trim().min(1, 'URL / file dokumen wajib diisi').max(600),
  fileSize: z.string().trim().max(40).optional().default(''),
  published: z.boolean().default(true),
});

export const testimonialUpsertSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  role: z.string().trim().min(2, 'Peran/status minimal 2 karakter').max(100),
  programName: z.string().trim().min(2, 'Nama program minimal 2 karakter').max(120),
  graduationYear: z.string().trim().max(15).optional().default(''),
  quote: z.string().trim().min(15, 'Testimoni minimal 15 karakter').max(600),
  photoUrl: z.string().trim().max(500).optional().default(''),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
});

export const settingsUpdateSchema = z.object({
  schoolName: z.string().trim().min(3).max(150),
  shortName: z.string().trim().min(2).max(40),
  tagline: z.string().trim().min(5).max(200),
  accreditation: z.string().trim().max(60).optional().default('Akreditasi A'),
  npsn: z.string().trim().max(30).optional().default(''),
  history: z.string().trim().min(10).max(4000).optional().default(''),
  vision: z.string().trim().min(10).max(1000).optional().default(''),
  missions: z.array(z.string().trim().min(3).max(400)).max(12).optional().default([]),
  headmasterName: z.string().trim().min(3).max(120),
  headmasterTitle: z.string().trim().min(3).max(120),
  headmasterQuote: z.string().trim().min(5).max(300),
  headmasterWelcome: z.string().trim().min(10).max(2000),
  academicYear: z.string().trim().min(4).max(30),
  ppdbOpen: z.boolean(),
  ppdbPeriod: z.string().trim().min(3).max(120),
  ppdbAnnouncement: z.string().trim().max(240),
  address: z.string().trim().min(5).max(300),
  phone: z.string().trim().min(5).max(30),
  whatsapp: z.string().trim().min(8).max(20),
  email: z.string().trim().email(),
  operatingHours: z.string().trim().min(5).max(200),
  mapsEmbedUrl: z.string().trim().optional().default(''),
  mapsLink: z.string().trim().optional().default(''),
  instagramUrl: z.string().trim().optional().default(''),
  facebookUrl: z.string().trim().optional().default(''),
  youtubeUrl: z.string().trim().optional().default(''),
  profileVideoYoutubeId: z.string().trim().optional().default(''),
  foundedYear: z.coerce.number().int().min(1950).max(2100),
  activeLearnersCount: z.coerce.number().int().min(0).max(100000),
  defaultTheme: z
    .enum(['flagship', 'obsidian', 'champagne', 'emerald', 'editorial', 'midnight', 'heritage'])
    .default('flagship')
    .transform((v) => normalizeThemeId(v)),
  telegramBotToken: z.string().trim().max(160).optional().default(''),
  telegramChatId: z.string().trim().max(80).optional().default(''),
  googleSiteVerification: z.string().trim().max(160).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().min(3, 'Email atau username wajib diisi'),
  password: z.string().min(4, 'Password wajib diisi'),
});
