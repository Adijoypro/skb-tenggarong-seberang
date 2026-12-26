import type { ThemeId } from './themes';

export type ProgramCategory = 'kesetaraan' | 'vokasi' | 'paud' | 'literasi';
export type NewsCategory = 'Pengumuman' | 'Akademik' | 'Pelatihan' | 'Prestasi' | 'Kegiatan' | 'TBM';
export type NewsStatus = 'published' | 'draft';
export type PpdbStatus = 'pending' | 'revision' | 'accepted' | 'rejected';
export type GalleryCategory = 'Pelatihan' | 'Kegiatan' | 'PAUD' | 'TBM' | 'Fasilitas';
export type InstructorStatus = 'aktif' | 'cuti' | 'nonaktif';
export type StudentStatus = 'aktif' | 'lulus' | 'cuti' | 'nonaktif';
export type MessageStatus = 'unread' | 'read' | 'replied';
export type DocumentCategory = 'Brosur PPDB' | 'Formulir' | 'Kalender & Jadwal' | 'Panduan' | 'SK & Regulasi';

export interface SiteSettings {
  schoolName: string;
  shortName: string;
  tagline: string;
  accreditation: string;
  npsn: string;
  history: string;
  vision: string;
  missions: string[];
  headmasterName: string;
  headmasterTitle: string;
  headmasterQuote: string;
  headmasterWelcome: string;
  academicYear: string;
  ppdbOpen: boolean;
  ppdbPeriod: string;
  ppdbAnnouncement: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  operatingHours: string;
  mapsEmbedUrl: string;
  mapsLink: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  profileVideoYoutubeId: string;
  foundedYear: number;
  activeLearnersCount: number;
  defaultTheme: ThemeId;
  telegramBotToken?: string;
  telegramChatId?: string;
  googleSiteVerification?: string;
}

export interface Program {
  id: string;
  slug: string;
  title: string;
  category: ProgramCategory;
  shortDesc: string;
  description: string;
  duration: string;
  schedule: string;
  quota: number;
  enrolledCount: number;
  feeLabel: string;
  certificateLabel: string;
  requirements: string[];
  curriculumHighlights: string[];
  imageUrl: string;
  isOpen: boolean;
  featured: boolean;
  createdAt: string;
}

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: NewsCategory;
  coverImage: string;
  author: string;
  status: NewsStatus;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface PpdbRegistration {
  id: string;
  registrationCode: string;
  fullName: string;
  nik: string;
  birthDate: string;
  gender: 'L' | 'P';
  phone: string;
  email: string;
  address: string;
  lastEducation: string;
  programId: string;
  programTitle: string;
  notes: string;
  attachmentUrl: string;
  attachmentName: string;
  status: PpdbStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  imageUrl: string;
  caption: string;
  eventDate: string;
  createdAt: string;
}

export interface Instructor {
  id: string;
  name: string;
  role: string;
  specialization: string;
  nipOrId: string;
  phone: string;
  email: string;
  status: InstructorStatus;
  bio: string;
  photoUrl: string;
}

export interface Student {
  id: string;
  nis: string;
  fullName: string;
  nik: string;
  gender: 'L' | 'P';
  phone: string;
  programId: string;
  programTitle: string;
  cohortYear: string;
  status: StudentStatus;
  certificateNumber: string;
  graduationDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  dateRange: string;
  description: string;
  status: 'past' | 'ongoing' | 'upcoming';
  sortOrder: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

export interface PublicDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  description: string;
  fileUrl: string;
  fileSize: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  programName: string;
  graduationYear: string;
  quote: string;
  photoUrl: string;
  featured: boolean;
  published: boolean;
  createdAt: string;
}

export interface SkbDatabase {
  settings: SiteSettings;
  programs: Program[];
  news: NewsPost[];
  ppdb: PpdbRegistration[];
  students: Student[];
  gallery: GalleryItem[];
  instructors: Instructor[];
  calendar: CalendarEvent[];
  faqs: FaqItem[];
  messages: ContactMessage[];
  documents: PublicDocument[];
  testimonials: Testimonial[];
}

export interface DashboardStats {
  totalRegistrations: number;
  pendingRegistrations: number;
  acceptedRegistrations: number;
  totalStudents: number;
  activeStudents: number;
  graduatedStudents: number;
  activePrograms: number;
  publishedNews: number;
  totalInstructors: number;
  totalGallery: number;
  totalDocuments: number;
  totalTestimonials: number;
  unreadMessages: number;
  dataSource: 'supabase' | 'local';
}
