import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  CalendarEvent,
  ContactMessage,
  DashboardStats,
  FaqItem,
  GalleryItem,
  Instructor,
  MessageStatus,
  NewsPost,
  PpdbRegistration,
  Program,
  PublicDocument,
  SiteSettings,
  SkbDatabase,
  Student,
  Testimonial,
} from '../types';
import { slugify } from '../utils';
import { SEED_DATA } from './seed';

let cachedAdminClient: SupabaseClient | null = null;

// Short-lived in-memory read cache + in-flight deduplication so PublicLayout + Page
// never fire duplicate Supabase REST roundtrips during the same page navigation.
const READ_CACHE_TTL_MS = 15_000;
const readCache = new Map<string, { value: unknown; expiresAt: number }>();
const inflightReads = new Map<string, Promise<unknown>>();

async function cachedRead<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = readCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }
  const existing = inflightReads.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fetcher()
    .then((value) => {
      readCache.set(key, { value, expiresAt: Date.now() + READ_CACHE_TTL_MS });
      return value;
    })
    .finally(() => {
      inflightReads.delete(key);
    });
  inflightReads.set(key, promise);
  return promise;
}

function invalidateReadCache(...keys: string[]) {
  for (const k of keys) {
    readCache.delete(k);
    inflightReads.delete(k);
  }
}

function readEnv(name: string): string {
  const fromImport = (import.meta.env as Record<string, string | undefined>)[name];
  const fromProcess = process.env[name];
  return (fromProcess || fromImport || '').trim();
}

export function isSupabaseConfigured(): boolean {
  const url = readEnv('PUBLIC_SUPABASE_URL');
  const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  return Boolean(url && serviceKey);
}

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;
  const url = readEnv('PUBLIC_SUPABASE_URL');
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  cachedAdminClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedAdminClient;
}

export function getSupabaseAnon(): SupabaseClient {
  const url = readEnv('PUBLIC_SUPABASE_URL');
  const key = readEnv('PUBLIC_SUPABASE_ANON_KEY') || readEnv('SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapProgram(row: Record<string, any>): Program {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    shortDesc: row.short_desc,
    description: row.description,
    duration: row.duration,
    schedule: row.schedule,
    quota: row.quota,
    enrolledCount: row.enrolled_count ?? 0,
    feeLabel: row.fee_label,
    certificateLabel: row.certificate_label,
    requirements: row.requirements ?? [],
    curriculumHighlights: row.curriculum_highlights ?? [],
    imageUrl: row.image_url || '/assets/herodepan.webp',
    isOpen: Boolean(row.is_open),
    featured: Boolean(row.featured),
    createdAt: row.created_at,
  };
}

function mapNews(row: Record<string, any>): NewsPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category,
    coverImage: row.cover_image || '/assets/herodepan.webp',
    author: row.author || 'Humas SKB',
    status: row.status,
    featured: Boolean(row.featured),
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  };
}

function mapPpdb(row: Record<string, any>): PpdbRegistration {
  return {
    id: row.id,
    registrationCode: row.registration_code,
    fullName: row.full_name,
    nik: row.nik,
    birthDate: row.birth_date,
    gender: row.gender,
    phone: row.phone,
    email: row.email || '',
    address: row.address,
    lastEducation: row.last_education,
    programId: row.program_id,
    programTitle: row.program_title,
    notes: row.notes || '',
    attachmentUrl: row.attachment_url || '',
    attachmentName: row.attachment_name || '',
    status: row.status,
    adminNote: row.admin_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDocument(row: Record<string, any>): PublicDocument {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description || '',
    fileUrl: row.file_url,
    fileSize: row.file_size || '',
    published: Boolean(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function mapTestimonial(row: Record<string, any>): Testimonial {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    programName: row.program_name,
    graduationYear: row.graduation_year || '',
    quote: row.quote,
    photoUrl: row.photo_url || '',
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    createdAt: row.created_at,
  };
}

function mapStudent(row: Record<string, any>): Student {
  return {
    id: row.id,
    nis: row.nis,
    fullName: row.full_name,
    nik: row.nik || '',
    gender: row.gender || 'L',
    phone: row.phone || '',
    programId: row.program_id || '',
    programTitle: row.program_title,
    cohortYear: row.cohort_year,
    status: row.status,
    certificateNumber: row.certificate_number || '',
    graduationDate: row.graduation_date || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGallery(row: Record<string, any>): GalleryItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    imageUrl: row.image_url,
    caption: row.caption || '',
    eventDate: row.event_date || '',
    createdAt: row.created_at,
  };
}

function mapInstructor(row: Record<string, any>): Instructor {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    specialization: row.specialization,
    nipOrId: row.nip_or_id || '-',
    phone: row.phone || '-',
    email: row.email || '',
    status: row.status,
    bio: row.bio || '',
    photoUrl: row.photo_url || '',
  };
}

function mapCalendar(row: Record<string, any>): CalendarEvent {
  return {
    id: row.id,
    title: row.title,
    dateRange: row.date_range,
    description: row.description,
    status: row.status,
    sortOrder: row.sort_order ?? 1,
  };
}

function mapFaq(row: Record<string, any>): FaqItem {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    sortOrder: row.sort_order ?? 1,
  };
}

function mapMessage(row: Record<string, any>): ContactMessage {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}

export const supabaseDb = {
  async getSettings(): Promise<SiteSettings> {
    return cachedRead('settings', async () => {
      const sb = getSupabaseAdmin();
      const { data } = await sb.from('site_settings').select('data').eq('id', 1).maybeSingle();
      return { ...SEED_DATA.settings, ...((data?.data as Partial<SiteSettings>) ?? {}) };
    });
  },

  async updateSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
    const sb = getSupabaseAdmin();
    invalidateReadCache('settings');
    const current = await this.getSettings();
    const merged = { ...current, ...input };
    const { error } = await sb
      .from('site_settings')
      .upsert({ id: 1, data: merged, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    invalidateReadCache('settings');
    return merged;
  },

  async getAll(): Promise<SkbDatabase> {
    const [
      settings,
      programs,
      news,
      ppdb,
      students,
      gallery,
      instructors,
      calendar,
      faqs,
      messages,
      documents,
      testimonials,
    ] = await Promise.all([
      this.getSettings(),
      this.getPrograms(),
      this.getNews(true),
      this.getPpdbList(),
      this.getStudents(),
      this.getGallery(),
      this.getInstructors(),
      this.getCalendar(),
      this.getFaqs(),
      this.getMessages(),
      this.getDocuments(true),
      this.getTestimonials(true),
    ]);
    return {
      settings,
      programs,
      news,
      ppdb,
      students,
      gallery,
      instructors,
      calendar,
      faqs,
      messages,
      documents,
      testimonials,
    };
  },

  async getPrograms(): Promise<Program[]> {
    return cachedRead('programs', async () => {
      const sb = getSupabaseAdmin();
      const { data, error } = await sb.from('programs').select('*').order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map(mapProgram);
    });
  },

  async getProgramBySlug(slug: string): Promise<Program | null> {
    const sb = getSupabaseAdmin();
    const { data } = await sb.from('programs').select('*').eq('slug', slug).maybeSingle();
    return data ? mapProgram(data) : null;
  },

  async createProgram(input: Omit<Program, 'id' | 'createdAt' | 'slug'> & { slug?: string }): Promise<Program> {
    const sb = getSupabaseAdmin();
    const slug = `${slugify(input.slug || input.title)}-${Date.now().toString(36).slice(-4)}`;
    const { data, error } = await sb
      .from('programs')
      .insert({
        slug,
        title: input.title,
        category: input.category,
        short_desc: input.shortDesc,
        description: input.description,
        duration: input.duration,
        schedule: input.schedule,
        quota: input.quota,
        enrolled_count: input.enrolledCount,
        fee_label: input.feeLabel,
        certificate_label: input.certificateLabel,
        requirements: input.requirements,
        curriculum_highlights: input.curriculumHighlights,
        image_url: input.imageUrl,
        is_open: input.isOpen,
        featured: input.featured,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    invalidateReadCache('programs');
    return mapProgram(data);
  },

  async updateProgram(id: string, input: Partial<Program>): Promise<Program | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.category !== undefined) payload.category = input.category;
    if (input.shortDesc !== undefined) payload.short_desc = input.shortDesc;
    if (input.description !== undefined) payload.description = input.description;
    if (input.duration !== undefined) payload.duration = input.duration;
    if (input.schedule !== undefined) payload.schedule = input.schedule;
    if (input.quota !== undefined) payload.quota = input.quota;
    if (input.enrolledCount !== undefined) payload.enrolled_count = input.enrolledCount;
    if (input.feeLabel !== undefined) payload.fee_label = input.feeLabel;
    if (input.certificateLabel !== undefined) payload.certificate_label = input.certificateLabel;
    if (input.requirements !== undefined) payload.requirements = input.requirements;
    if (input.curriculumHighlights !== undefined) payload.curriculum_highlights = input.curriculumHighlights;
    if (input.imageUrl !== undefined) payload.image_url = input.imageUrl;
    if (input.isOpen !== undefined) payload.is_open = input.isOpen;
    if (input.featured !== undefined) payload.featured = input.featured;
    const { data, error } = await sb.from('programs').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    invalidateReadCache('programs');
    return data ? mapProgram(data) : null;
  },

  async deleteProgram(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('programs').delete().eq('id', id);
    invalidateReadCache('programs');
    return !error;
  },

  async getNews(includeDraft = false): Promise<NewsPost[]> {
    if (!includeDraft) {
      return cachedRead('news:published', async () => {
        const sb = getSupabaseAdmin();
        const { data, error } = await sb
          .from('news_posts')
          .select('*')
          .eq('status', 'published')
          .order('published_at', { ascending: false });
        if (error) throw new Error(error.message);
        return (data ?? []).map(mapNews);
      });
    }
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('news_posts').select('*').order('published_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapNews);
  },

  async getNewsBySlug(slug: string, includeDraft = false): Promise<NewsPost | null> {
    const sb = getSupabaseAdmin();
    let query = sb.from('news_posts').select('*').eq('slug', slug);
    if (!includeDraft) query = query.eq('status', 'published');
    const { data } = await query.maybeSingle();
    return data ? mapNews(data) : null;
  },

  async createNews(
    input: Omit<NewsPost, 'id' | 'slug' | 'publishedAt' | 'updatedAt'> & { slug?: string },
  ): Promise<NewsPost> {
    const sb = getSupabaseAdmin();
    if (input.featured) {
      await sb.from('news_posts').update({ featured: false }).eq('featured', true);
    }
    const slug = `${slugify(input.slug || input.title)}-${Date.now().toString(36).slice(-4)}`;
    const { data, error } = await sb
      .from('news_posts')
      .insert({
        slug,
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        category: input.category,
        cover_image: input.coverImage,
        author: input.author,
        status: input.status,
        featured: input.featured,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    invalidateReadCache('news:published');
    return mapNews(data);
  },

  async updateNews(id: string, input: Partial<NewsPost>): Promise<NewsPost | null> {
    const sb = getSupabaseAdmin();
    if (input.featured) {
      await sb.from('news_posts').update({ featured: false }).eq('featured', true);
    }
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (input.title !== undefined) payload.title = input.title;
    if (input.excerpt !== undefined) payload.excerpt = input.excerpt;
    if (input.content !== undefined) payload.content = input.content;
    if (input.category !== undefined) payload.category = input.category;
    if (input.coverImage !== undefined) payload.cover_image = input.coverImage;
    if (input.author !== undefined) payload.author = input.author;
    if (input.status !== undefined) payload.status = input.status;
    if (input.featured !== undefined) payload.featured = input.featured;
    const { data, error } = await sb.from('news_posts').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    invalidateReadCache('news:published');
    return data ? mapNews(data) : null;
  },

  async deleteNews(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('news_posts').delete().eq('id', id);
    invalidateReadCache('news:published');
    return !error;
  },

  async getPpdbList(): Promise<PpdbRegistration[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('ppdb_registrations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapPpdb);
  },

  async findPpdbByCodeOrNik(query: string): Promise<PpdbRegistration[]> {
    const sb = getSupabaseAdmin();
    const clean = query.trim();
    if (!clean) return [];
    const { data, error } = await sb
      .from('ppdb_registrations')
      .select('*')
      .or(`registration_code.ilike.${clean},nik.eq.${clean}`)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapPpdb);
  },

  async createPpdb(
    input: Omit<PpdbRegistration, 'id' | 'registrationCode' | 'programTitle' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt'>,
    options?: { allowClosed?: boolean },
  ): Promise<PpdbRegistration> {
    const sb = getSupabaseAdmin();
    const { data: prog } = await sb
      .from('programs')
      .select('id, title, quota, enrolled_count, is_open')
      .eq('id', input.programId)
      .maybeSingle();
    if (!prog) throw new Error('Program yang dipilih tidak ditemukan.');
    if (!options?.allowClosed && !prog.is_open) {
      throw new Error(`Pendaftaran untuk program "${prog.title}" saat ini sedang ditutup.`);
    }
    if (prog.quota > 0 && (prog.enrolled_count ?? 0) >= prog.quota) {
      throw new Error(
        `Kuota program "${prog.title}" sudah penuh (${prog.quota} kursi). Silakan pilih program lain atau hubungi admin SKB.`,
      );
    }

    const { data: existingDup } = await sb
      .from('ppdb_registrations')
      .select('registration_code, status')
      .eq('nik', input.nik)
      .eq('program_id', prog.id)
      .neq('status', 'rejected')
      .limit(1)
      .maybeSingle();
    if (existingDup) {
      throw new Error(
        `NIK ini sudah terdaftar pada program "${prog.title}" (Kode: ${existingDup.registration_code}). Silakan pantau status Anda di halaman Cek Status.`,
      );
    }

    const { data: latestCodes } = await sb
      .from('ppdb_registrations')
      .select('registration_code')
      .order('created_at', { ascending: false })
      .limit(20);
    const maxNum = (latestCodes ?? []).reduce((acc, row) => {
      const m = String(row.registration_code || '').match(/(\d+)$/);
      return Math.max(acc, m ? parseInt(m[1], 10) : 0);
    }, 0);
    const year = new Date().getFullYear();
    const seq = String(maxNum + 1).padStart(4, '0');
    const registrationCode = `PPDB-${year}-${seq}`;

    const baseRow: Record<string, any> = {
      registration_code: registrationCode,
      full_name: input.fullName,
      nik: input.nik,
      birth_date: input.birthDate,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      address: input.address,
      last_education: input.lastEducation,
      program_id: prog.id,
      program_title: prog.title,
      notes: input.notes,
      status: 'pending',
      admin_note: '',
    };
    if (input.attachmentUrl) {
      baseRow.attachment_url = input.attachmentUrl;
      baseRow.attachment_name = input.attachmentName || 'Berkas Pendaftaran';
    }

    let { data, error } = await sb.from('ppdb_registrations').insert(baseRow).select('*').single();
    if (error && /attachment_url|attachment_name/i.test(error.message)) {
      delete baseRow.attachment_url;
      delete baseRow.attachment_name;
      const retry = await sb.from('ppdb_registrations').insert(baseRow).select('*').single();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    await sb
      .from('programs')
      .update({ enrolled_count: (prog.enrolled_count ?? 0) + 1 })
      .eq('id', prog.id);
    invalidateReadCache('programs');
    return mapPpdb(data);
  },

  async updatePpdb(id: string, input: Partial<PpdbRegistration>): Promise<PpdbRegistration | null> {
    const sb = getSupabaseAdmin();
    const { data: prev } = await sb
      .from('ppdb_registrations')
      .select('program_id, status')
      .eq('id', id)
      .maybeSingle();

    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (input.status !== undefined) payload.status = input.status;
    if (input.adminNote !== undefined) payload.admin_note = input.adminNote;
    if (input.fullName !== undefined) payload.full_name = input.fullName;
    if (input.nik !== undefined) payload.nik = input.nik;
    if (input.birthDate !== undefined) payload.birth_date = input.birthDate;
    if (input.gender !== undefined) payload.gender = input.gender;
    if (input.phone !== undefined) payload.phone = input.phone;
    if (input.email !== undefined) payload.email = input.email;
    if (input.address !== undefined) payload.address = input.address;
    if (input.lastEducation !== undefined) payload.last_education = input.lastEducation;
    if (input.notes !== undefined) payload.notes = input.notes;
    if (input.attachmentUrl !== undefined) payload.attachment_url = input.attachmentUrl;
    if (input.attachmentName !== undefined) payload.attachment_name = input.attachmentName;
    if (input.programId !== undefined) {
      const { data: prog } = await sb.from('programs').select('id, title').eq('id', input.programId).maybeSingle();
      if (prog) {
        payload.program_id = prog.id;
        payload.program_title = prog.title;
      }
    }
    let { data, error } = await sb.from('ppdb_registrations').update(payload).eq('id', id).select('*').maybeSingle();
    if (error && /attachment_url|attachment_name/i.test(error.message)) {
      delete payload.attachment_url;
      delete payload.attachment_name;
      const retry = await sb.from('ppdb_registrations').update(payload).eq('id', id).select('*').maybeSingle();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);

    if (prev && input.status && input.status !== prev.status) {
      const progId = input.programId || prev.program_id;
      if (progId) {
        const { data: prog } = await sb.from('programs').select('enrolled_count').eq('id', progId).maybeSingle();
        if (prog) {
          const delta =
            prev.status !== 'rejected' && input.status === 'rejected'
              ? -1
              : prev.status === 'rejected' && input.status !== 'rejected'
                ? 1
                : 0;
          if (delta !== 0) {
            await sb
              .from('programs')
              .update({ enrolled_count: Math.max(0, (prog.enrolled_count ?? 0) + delta) })
              .eq('id', progId);
            invalidateReadCache('programs');
          }
        }
      }
    }

    return data ? mapPpdb(data) : null;
  },

  async deletePpdb(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { data: prev } = await sb
      .from('ppdb_registrations')
      .select('program_id, status')
      .eq('id', id)
      .maybeSingle();
    const { error } = await sb.from('ppdb_registrations').delete().eq('id', id);
    if (!error && prev && prev.status !== 'rejected' && prev.program_id) {
      const { data: prog } = await sb
        .from('programs')
        .select('enrolled_count')
        .eq('id', prev.program_id)
        .maybeSingle();
      if (prog) {
        await sb
          .from('programs')
          .update({ enrolled_count: Math.max(0, (prog.enrolled_count ?? 0) - 1) })
          .eq('id', prev.program_id);
        invalidateReadCache('programs');
      }
    }
    return !error;
  },

  // ==================== STUDENTS ====================
  async getStudents(): Promise<Student[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('students').select('*').order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []).map(mapStudent);
  },

  async findStudentByCertificateOrNis(query: string): Promise<Student[]> {
    const sb = getSupabaseAdmin();
    const clean = query.trim();
    if (!clean) return [];
    let { data, error } = await sb
      .from('students')
      .select('*')
      .or(`nis.ilike.${clean},certificate_number.ilike.${clean}`)
      .order('created_at', { ascending: false });
    if (error && /certificate_number/i.test(error.message)) {
      const retry = await sb
        .from('students')
        .select('*')
        .ilike('nis', clean)
        .order('created_at', { ascending: false });
      data = retry.data;
      error = retry.error;
    }
    if (error) return [];
    return (data ?? []).map(mapStudent);
  },

  async createStudent(input: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>): Promise<Student> {
    const sb = getSupabaseAdmin();
    const row: Record<string, any> = {
      nis: input.nis,
      full_name: input.fullName,
      nik: input.nik,
      gender: input.gender,
      phone: input.phone,
      program_id: input.programId || null,
      program_title: input.programTitle,
      cohort_year: input.cohortYear,
      status: input.status,
      notes: input.notes,
    };
    if (input.certificateNumber) row.certificate_number = input.certificateNumber;
    if (input.graduationDate) row.graduation_date = input.graduationDate;

    let { data, error } = await sb.from('students').insert(row).select('*').single();
    if (error && /certificate_number|graduation_date/i.test(error.message)) {
      delete row.certificate_number;
      delete row.graduation_date;
      const retry = await sb.from('students').insert(row).select('*').single();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    return mapStudent(data);
  },

  async updateStudent(id: string, input: Partial<Student>): Promise<Student | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (input.nis !== undefined) payload.nis = input.nis;
    if (input.fullName !== undefined) payload.full_name = input.fullName;
    if (input.nik !== undefined) payload.nik = input.nik;
    if (input.gender !== undefined) payload.gender = input.gender;
    if (input.phone !== undefined) payload.phone = input.phone;
    if (input.programId !== undefined) payload.program_id = input.programId || null;
    if (input.programTitle !== undefined) payload.program_title = input.programTitle;
    if (input.cohortYear !== undefined) payload.cohort_year = input.cohortYear;
    if (input.status !== undefined) payload.status = input.status;
    if (input.certificateNumber !== undefined) payload.certificate_number = input.certificateNumber;
    if (input.graduationDate !== undefined) payload.graduation_date = input.graduationDate;
    if (input.notes !== undefined) payload.notes = input.notes;

    let { data, error } = await sb.from('students').update(payload).eq('id', id).select('*').maybeSingle();
    if (error && /certificate_number|graduation_date/i.test(error.message)) {
      delete payload.certificate_number;
      delete payload.graduation_date;
      const retry = await sb.from('students').update(payload).eq('id', id).select('*').maybeSingle();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    return data ? mapStudent(data) : null;
  },

  async deleteStudent(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('students').delete().eq('id', id);
    return !error;
  },

  async promotePpdbToStudent(ppdbId: string): Promise<Student> {
    const sb = getSupabaseAdmin();
    const { data: reg } = await sb.from('ppdb_registrations').select('*').eq('id', ppdbId).single();
    if (!reg) throw new Error('Data pendaftar tidak ditemukan');
    const year = String(new Date().getFullYear());
    const { count } = await sb.from('students').select('*', { count: 'exact', head: true });
    const nis = `${year}-${String((count ?? 0) + 1).padStart(3, '0')}`;
    const student = await this.createStudent({
      nis,
      fullName: reg.full_name,
      nik: reg.nik,
      gender: reg.gender,
      phone: reg.phone,
      programId: reg.program_id || '',
      programTitle: reg.program_title,
      cohortYear: year,
      status: 'aktif',
      certificateNumber: '',
      graduationDate: '',
      notes: `Dipromosikan dari PPDB ${reg.registration_code}`,
    });
    await sb.from('ppdb_registrations').update({ status: 'accepted' }).eq('id', ppdbId);
    return student;
  },

  // ==================== GALLERY ====================
  async getGallery(): Promise<GalleryItem[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('gallery_items').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapGallery);
  },

  async createGalleryItem(input: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('gallery_items')
      .insert({
        title: input.title,
        category: input.category,
        image_url: input.imageUrl,
        caption: input.caption,
        event_date: input.eventDate,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapGallery(data);
  },

  async updateGalleryItem(id: string, input: Partial<GalleryItem>): Promise<GalleryItem | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.category !== undefined) payload.category = input.category;
    if (input.imageUrl !== undefined) payload.image_url = input.imageUrl;
    if (input.caption !== undefined) payload.caption = input.caption;
    if (input.eventDate !== undefined) payload.event_date = input.eventDate;
    const { data, error } = await sb.from('gallery_items').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapGallery(data) : null;
  },

  async deleteGalleryItem(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('gallery_items').delete().eq('id', id);
    return !error;
  },

  // ==================== INSTRUCTORS ====================
  async getInstructors(): Promise<Instructor[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('instructors').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapInstructor);
  },

  async createInstructor(input: Omit<Instructor, 'id'>): Promise<Instructor> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('instructors')
      .insert({
        name: input.name,
        role: input.role,
        specialization: input.specialization,
        nip_or_id: input.nipOrId,
        phone: input.phone,
        email: input.email,
        status: input.status,
        bio: input.bio,
        photo_url: input.photoUrl,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapInstructor(data);
  },

  async updateInstructor(id: string, input: Partial<Instructor>): Promise<Instructor | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.role !== undefined) payload.role = input.role;
    if (input.specialization !== undefined) payload.specialization = input.specialization;
    if (input.nipOrId !== undefined) payload.nip_or_id = input.nipOrId;
    if (input.phone !== undefined) payload.phone = input.phone;
    if (input.email !== undefined) payload.email = input.email;
    if (input.status !== undefined) payload.status = input.status;
    if (input.bio !== undefined) payload.bio = input.bio;
    if (input.photoUrl !== undefined) payload.photo_url = input.photoUrl;
    const { data, error } = await sb.from('instructors').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapInstructor(data) : null;
  },

  async deleteInstructor(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('instructors').delete().eq('id', id);
    return !error;
  },

  // ==================== CALENDAR ====================
  async getCalendar(): Promise<CalendarEvent[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('calendar_events').select('*').order('sort_order', { ascending: true });
    if (error) return SEED_DATA.calendar;
    return (data ?? []).map(mapCalendar);
  },

  async createCalendarEvent(input: Omit<CalendarEvent, 'id'>): Promise<CalendarEvent> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('calendar_events')
      .insert({
        title: input.title,
        date_range: input.dateRange,
        description: input.description,
        status: input.status,
        sort_order: input.sortOrder,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapCalendar(data);
  },

  async updateCalendarEvent(id: string, input: Partial<CalendarEvent>): Promise<CalendarEvent | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.dateRange !== undefined) payload.date_range = input.dateRange;
    if (input.description !== undefined) payload.description = input.description;
    if (input.status !== undefined) payload.status = input.status;
    if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;
    const { data, error } = await sb.from('calendar_events').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapCalendar(data) : null;
  },

  async deleteCalendarEvent(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('calendar_events').delete().eq('id', id);
    return !error;
  },

  // ==================== FAQS ====================
  async getFaqs(): Promise<FaqItem[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('faq_items').select('*').order('sort_order', { ascending: true });
    if (error) return SEED_DATA.faqs;
    return (data ?? []).map(mapFaq);
  },

  async createFaq(input: Omit<FaqItem, 'id'>): Promise<FaqItem> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('faq_items')
      .insert({ question: input.question, answer: input.answer, sort_order: input.sortOrder })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapFaq(data);
  },

  async updateFaq(id: string, input: Partial<FaqItem>): Promise<FaqItem | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.question !== undefined) payload.question = input.question;
    if (input.answer !== undefined) payload.answer = input.answer;
    if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;
    const { data, error } = await sb.from('faq_items').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapFaq(data) : null;
  },

  async deleteFaq(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('faq_items').delete().eq('id', id);
    return !error;
  },

  // ==================== MESSAGES ====================
  async getMessages(): Promise<ContactMessage[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from('contact_messages').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapMessage);
  },

  async createMessage(input: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>): Promise<ContactMessage> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('contact_messages')
      .insert({
        name: input.name,
        email: input.email,
        phone: input.phone,
        subject: input.subject,
        message: input.message,
        status: 'unread',
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapMessage(data);
  },

  async updateMessageStatus(id: string, status: MessageStatus): Promise<ContactMessage | null> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('contact_messages')
      .update({ status })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapMessage(data) : null;
  },

  async deleteMessage(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('contact_messages').delete().eq('id', id);
    return !error;
  },

  // ==================== PUBLIC DOCUMENTS (PUSAT UNDUHAN) ====================
  async getDocuments(includeUnpublished = false): Promise<PublicDocument[]> {
    const fetchDocs = async () => {
      const sb = getSupabaseAdmin();
      let query = sb.from('public_documents').select('*').order('updated_at', { ascending: false });
      if (!includeUnpublished) query = query.eq('published', true);
      const { data, error } = await query;
      if (error) return [];
      return (data ?? []).map(mapDocument);
    };
    if (!includeUnpublished) return cachedRead('documents:public', fetchDocs);
    return fetchDocs();
  },

  async createDocument(
    input: Omit<PublicDocument, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<PublicDocument> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('public_documents')
      .insert({
        title: input.title,
        category: input.category,
        description: input.description,
        file_url: input.fileUrl,
        file_size: input.fileSize,
        published: input.published,
      })
      .select('*')
      .single();
    if (error) {
      if (/relation|does not exist|public_documents/i.test(error.message)) {
        throw new Error('Tabel public_documents belum dibuat di Supabase. Jalankan skrip migrasi SQL di Supabase SQL Editor.');
      }
      throw new Error(error.message);
    }
    invalidateReadCache('documents:public');
    return mapDocument(data);
  },

  async updateDocument(id: string, input: Partial<PublicDocument>): Promise<PublicDocument | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (input.title !== undefined) payload.title = input.title;
    if (input.category !== undefined) payload.category = input.category;
    if (input.description !== undefined) payload.description = input.description;
    if (input.fileUrl !== undefined) payload.file_url = input.fileUrl;
    if (input.fileSize !== undefined) payload.file_size = input.fileSize;
    if (input.published !== undefined) payload.published = input.published;
    const { data, error } = await sb.from('public_documents').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    invalidateReadCache('documents:public');
    return data ? mapDocument(data) : null;
  },

  async deleteDocument(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('public_documents').delete().eq('id', id);
    invalidateReadCache('documents:public');
    return !error;
  },

  // ==================== TESTIMONIALS ====================
  async getTestimonials(includeUnpublished = false): Promise<Testimonial[]> {
    const fetchTestimonials = async () => {
      const sb = getSupabaseAdmin();
      let query = sb
        .from('testimonials')
        .select('*')
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false });
      if (!includeUnpublished) query = query.eq('published', true);
      const { data, error } = await query;
      if (error) return [];
      return (data ?? []).map(mapTestimonial);
    };
    if (!includeUnpublished) return cachedRead('testimonials:public', fetchTestimonials);
    return fetchTestimonials();
  },

  async createTestimonial(input: Omit<Testimonial, 'id' | 'createdAt'>): Promise<Testimonial> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from('testimonials')
      .insert({
        name: input.name,
        role: input.role,
        program_name: input.programName,
        graduation_year: input.graduationYear,
        quote: input.quote,
        photo_url: input.photoUrl,
        featured: input.featured,
        published: input.published,
      })
      .select('*')
      .single();
    if (error) {
      if (/relation|does not exist|testimonials/i.test(error.message)) {
        throw new Error('Tabel testimonials belum dibuat di Supabase. Jalankan skrip migrasi SQL di Supabase SQL Editor.');
      }
      throw new Error(error.message);
    }
    invalidateReadCache('testimonials:public');
    return mapTestimonial(data);
  },

  async updateTestimonial(id: string, input: Partial<Testimonial>): Promise<Testimonial | null> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, any> = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.role !== undefined) payload.role = input.role;
    if (input.programName !== undefined) payload.program_name = input.programName;
    if (input.graduationYear !== undefined) payload.graduation_year = input.graduationYear;
    if (input.quote !== undefined) payload.quote = input.quote;
    if (input.photoUrl !== undefined) payload.photo_url = input.photoUrl;
    if (input.featured !== undefined) payload.featured = input.featured;
    if (input.published !== undefined) payload.published = input.published;
    const { data, error } = await sb.from('testimonials').update(payload).eq('id', id).select('*').maybeSingle();
    if (error) throw new Error(error.message);
    invalidateReadCache('testimonials:public');
    return data ? mapTestimonial(data) : null;
  },

  async deleteTestimonial(id: string): Promise<boolean> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from('testimonials').delete().eq('id', id);
    invalidateReadCache('testimonials:public');
    return !error;
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const all = await this.getAll();
    return {
      totalRegistrations: all.ppdb.length,
      pendingRegistrations: all.ppdb.filter((p) => p.status === 'pending').length,
      acceptedRegistrations: all.ppdb.filter((p) => p.status === 'accepted').length,
      totalStudents: all.students.length,
      activeStudents: all.students.filter((s) => s.status === 'aktif').length,
      graduatedStudents: all.students.filter((s) => s.status === 'lulus').length,
      activePrograms: all.programs.filter((p) => p.isOpen).length,
      publishedNews: all.news.filter((n) => n.status === 'published').length,
      totalInstructors: all.instructors.filter((i) => i.status === 'aktif').length,
      totalGallery: all.gallery.length,
      totalDocuments: all.documents.filter((d) => d.published).length,
      totalTestimonials: all.testimonials.filter((t) => t.published).length,
      unreadMessages: all.messages.filter((m) => m.status === 'unread').length,
      dataSource: 'supabase',
    };
  },
};
