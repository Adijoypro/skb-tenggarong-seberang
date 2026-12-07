import fs from 'node:fs/promises';
import path from 'node:path';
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
  SiteSettings,
  SkbDatabase,
  Student,
} from '../types';
import { generateId, slugify } from '../utils';
import { SEED_DATA } from './seed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'skb-data.json');

let writeQueue = Promise.resolve();

async function ensureDbFile(): Promise<SkbDatabase> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SkbDatabase>;
    return {
      settings: { ...SEED_DATA.settings, ...(parsed.settings ?? {}) },
      programs: parsed.programs ?? SEED_DATA.programs,
      news: parsed.news ?? SEED_DATA.news,
      ppdb: parsed.ppdb ?? SEED_DATA.ppdb,
      students: parsed.students ?? SEED_DATA.students,
      gallery: parsed.gallery ?? SEED_DATA.gallery,
      instructors: parsed.instructors ?? SEED_DATA.instructors,
      calendar: parsed.calendar ?? SEED_DATA.calendar,
      faqs: parsed.faqs ?? SEED_DATA.faqs,
      messages: parsed.messages ?? SEED_DATA.messages,
    };
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const initial = structuredClone(SEED_DATA);
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

async function mutateDb<T>(fn: (db: SkbDatabase) => T): Promise<T> {
  const run = async () => {
    const db = await ensureDbFile();
    const result = fn(db);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export const localDb = {
  async getAll(): Promise<SkbDatabase> {
    const db = await ensureDbFile();
    return {
      ...db,
      calendar: [...db.calendar].sort((a, b) => a.sortOrder - b.sortOrder),
      faqs: [...db.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },

  async getSettings(): Promise<SiteSettings> {
    const db = await ensureDbFile();
    return db.settings;
  },

  async updateSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
    return mutateDb((db) => {
      db.settings = { ...db.settings, ...input };
      return db.settings;
    });
  },

  // ==================== PROGRAMS ====================
  async getPrograms(): Promise<Program[]> {
    const db = await ensureDbFile();
    return db.programs;
  },

  async getProgramBySlug(slug: string): Promise<Program | null> {
    const db = await ensureDbFile();
    return db.programs.find((p) => p.slug === slug) ?? null;
  },

  async createProgram(input: Omit<Program, 'id' | 'createdAt' | 'slug'> & { slug?: string }): Promise<Program> {
    return mutateDb((db) => {
      const baseSlug = slugify(input.slug || input.title);
      const uniqueSlug = db.programs.some((p) => p.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36)}`
        : baseSlug;
      const item: Program = {
        ...input,
        id: generateId('prog'),
        slug: uniqueSlug,
        createdAt: new Date().toISOString(),
      };
      db.programs.unshift(item);
      return item;
    });
  },

  async updateProgram(id: string, input: Partial<Program>): Promise<Program | null> {
    return mutateDb((db) => {
      const idx = db.programs.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      db.programs[idx] = { ...db.programs[idx], ...input, id };
      return db.programs[idx];
    });
  },

  async deleteProgram(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.programs.length;
      db.programs = db.programs.filter((p) => p.id !== id);
      return db.programs.length < before;
    });
  },

  // ==================== NEWS ====================
  async getNews(includeDraft = false): Promise<NewsPost[]> {
    const db = await ensureDbFile();
    const list = includeDraft ? db.news : db.news.filter((n) => n.status === 'published');
    return [...list].sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  },

  async getNewsBySlug(slug: string, includeDraft = false): Promise<NewsPost | null> {
    const db = await ensureDbFile();
    const post = db.news.find((n) => n.slug === slug);
    if (!post) return null;
    if (!includeDraft && post.status !== 'published') return null;
    return post;
  },

  async createNews(
    input: Omit<NewsPost, 'id' | 'slug' | 'publishedAt' | 'updatedAt'> & { slug?: string },
  ): Promise<NewsPost> {
    return mutateDb((db) => {
      const baseSlug = slugify(input.slug || input.title);
      const uniqueSlug = db.news.some((n) => n.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36)}`
        : baseSlug;
      if (input.featured) {
        db.news.forEach((n) => {
          n.featured = false;
        });
      }
      const now = new Date().toISOString();
      const post: NewsPost = {
        ...input,
        id: generateId('news'),
        slug: uniqueSlug,
        publishedAt: now,
        updatedAt: now,
      };
      db.news.unshift(post);
      return post;
    });
  },

  async updateNews(id: string, input: Partial<NewsPost>): Promise<NewsPost | null> {
    return mutateDb((db) => {
      const idx = db.news.findIndex((n) => n.id === id);
      if (idx === -1) return null;
      if (input.featured) {
        db.news.forEach((n) => {
          n.featured = false;
        });
      }
      db.news[idx] = {
        ...db.news[idx],
        ...input,
        id,
        updatedAt: new Date().toISOString(),
      };
      return db.news[idx];
    });
  },

  async deleteNews(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.news.length;
      db.news = db.news.filter((n) => n.id !== id);
      return db.news.length < before;
    });
  },

  // ==================== PPDB ====================
  async getPpdbList(): Promise<PpdbRegistration[]> {
    const db = await ensureDbFile();
    return [...db.ppdb].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async findPpdbByCodeOrNik(query: string): Promise<PpdbRegistration[]> {
    const db = await ensureDbFile();
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return db.ppdb.filter(
      (item) => item.registrationCode.toLowerCase() === q || item.nik.toLowerCase() === q,
    );
  },

  async createPpdb(
    input: Omit<PpdbRegistration, 'id' | 'registrationCode' | 'programTitle' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt'>,
  ): Promise<PpdbRegistration> {
    return mutateDb((db) => {
      const program = db.programs.find((p) => p.id === input.programId);
      if (!program) {
        throw new Error('Program yang dipilih tidak ditemukan');
      }
      const year = new Date().getFullYear();
      const maxNum = db.ppdb.reduce((acc, item) => {
        const m = item.registrationCode.match(/(\d+)$/);
        return Math.max(acc, m ? parseInt(m[1], 10) : 0);
      }, 0);
      const seq = String(maxNum + 1).padStart(4, '0');
      const now = new Date().toISOString();
      const entry: PpdbRegistration = {
        ...input,
        id: generateId('ppdb'),
        registrationCode: `PPDB-${year}-${seq}`,
        programTitle: program.title,
        status: 'pending',
        adminNote: '',
        createdAt: now,
        updatedAt: now,
      };
      db.ppdb.unshift(entry);
      program.enrolledCount = (program.enrolledCount ?? 0) + 1;
      return entry;
    });
  },

  async updatePpdb(id: string, input: Partial<PpdbRegistration>): Promise<PpdbRegistration | null> {
    return mutateDb((db) => {
      const idx = db.ppdb.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      let programTitle = db.ppdb[idx].programTitle;
      if (input.programId && input.programId !== db.ppdb[idx].programId) {
        const prog = db.programs.find((p) => p.id === input.programId);
        if (prog) programTitle = prog.title;
      }
      db.ppdb[idx] = {
        ...db.ppdb[idx],
        ...input,
        id,
        programTitle,
        updatedAt: new Date().toISOString(),
      };
      return db.ppdb[idx];
    });
  },

  async deletePpdb(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.ppdb.length;
      db.ppdb = db.ppdb.filter((p) => p.id !== id);
      return db.ppdb.length < before;
    });
  },

  // ==================== STUDENTS & ALUMNI ====================
  async getStudents(): Promise<Student[]> {
    const db = await ensureDbFile();
    return [...db.students].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createStudent(input: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>): Promise<Student> {
    return mutateDb((db) => {
      const now = new Date().toISOString();
      const item: Student = {
        ...input,
        id: generateId('std'),
        createdAt: now,
        updatedAt: now,
      };
      db.students.unshift(item);
      return item;
    });
  },

  async updateStudent(id: string, input: Partial<Student>): Promise<Student | null> {
    return mutateDb((db) => {
      const idx = db.students.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      db.students[idx] = {
        ...db.students[idx],
        ...input,
        id,
        updatedAt: new Date().toISOString(),
      };
      return db.students[idx];
    });
  },

  async deleteStudent(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.students.length;
      db.students = db.students.filter((s) => s.id !== id);
      return db.students.length < before;
    });
  },

  async promotePpdbToStudent(ppdbId: string): Promise<Student> {
    return mutateDb((db) => {
      const reg = db.ppdb.find((p) => p.id === ppdbId);
      if (!reg) throw new Error('Data pendaftar tidak ditemukan');
      const existing = db.students.find((s) => s.nik && s.nik === reg.nik && s.programId === reg.programId);
      if (existing) throw new Error('Pendaftar ini sudah tercatat di data Siswa & Alumni.');

      const year = String(new Date().getFullYear());
      const seq = String(db.students.length + 1).padStart(3, '0');
      const now = new Date().toISOString();
      const student: Student = {
        id: generateId('std'),
        nis: `${year}-${seq}`,
        fullName: reg.fullName,
        nik: reg.nik,
        gender: reg.gender,
        phone: reg.phone,
        programId: reg.programId,
        programTitle: reg.programTitle,
        cohortYear: year,
        status: 'aktif',
        notes: `Dipromosikan dari PPDB ${reg.registrationCode}`,
        createdAt: now,
        updatedAt: now,
      };
      db.students.unshift(student);
      reg.status = 'accepted';
      reg.updatedAt = now;
      return student;
    });
  },

  // ==================== GALLERY ====================
  async getGallery(): Promise<GalleryItem[]> {
    const db = await ensureDbFile();
    return [...db.gallery].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createGalleryItem(input: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem> {
    return mutateDb((db) => {
      const item: GalleryItem = {
        ...input,
        id: generateId('gal'),
        createdAt: new Date().toISOString(),
      };
      db.gallery.unshift(item);
      return item;
    });
  },

  async updateGalleryItem(id: string, input: Partial<GalleryItem>): Promise<GalleryItem | null> {
    return mutateDb((db) => {
      const idx = db.gallery.findIndex((g) => g.id === id);
      if (idx === -1) return null;
      db.gallery[idx] = { ...db.gallery[idx], ...input, id };
      return db.gallery[idx];
    });
  },

  async deleteGalleryItem(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.gallery.length;
      db.gallery = db.gallery.filter((g) => g.id !== id);
      return db.gallery.length < before;
    });
  },

  // ==================== INSTRUCTORS ====================
  async getInstructors(): Promise<Instructor[]> {
    const db = await ensureDbFile();
    return db.instructors;
  },

  async createInstructor(input: Omit<Instructor, 'id'>): Promise<Instructor> {
    return mutateDb((db) => {
      const item: Instructor = {
        ...input,
        id: generateId('inst'),
      };
      db.instructors.unshift(item);
      return item;
    });
  },

  async updateInstructor(id: string, input: Partial<Instructor>): Promise<Instructor | null> {
    return mutateDb((db) => {
      const idx = db.instructors.findIndex((i) => i.id === id);
      if (idx === -1) return null;
      db.instructors[idx] = { ...db.instructors[idx], ...input, id };
      return db.instructors[idx];
    });
  },

  async deleteInstructor(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.instructors.length;
      db.instructors = db.instructors.filter((i) => i.id !== id);
      return db.instructors.length < before;
    });
  },

  // ==================== CALENDAR ====================
  async getCalendar(): Promise<CalendarEvent[]> {
    const db = await ensureDbFile();
    return [...db.calendar].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createCalendarEvent(input: Omit<CalendarEvent, 'id'>): Promise<CalendarEvent> {
    return mutateDb((db) => {
      const item: CalendarEvent = { ...input, id: generateId('cal') };
      db.calendar.push(item);
      return item;
    });
  },

  async updateCalendarEvent(id: string, input: Partial<CalendarEvent>): Promise<CalendarEvent | null> {
    return mutateDb((db) => {
      const idx = db.calendar.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      db.calendar[idx] = { ...db.calendar[idx], ...input, id };
      return db.calendar[idx];
    });
  },

  async deleteCalendarEvent(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.calendar.length;
      db.calendar = db.calendar.filter((c) => c.id !== id);
      return db.calendar.length < before;
    });
  },

  // ==================== FAQS ====================
  async getFaqs(): Promise<FaqItem[]> {
    const db = await ensureDbFile();
    return [...db.faqs].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createFaq(input: Omit<FaqItem, 'id'>): Promise<FaqItem> {
    return mutateDb((db) => {
      const item: FaqItem = { ...input, id: generateId('faq') };
      db.faqs.push(item);
      return item;
    });
  },

  async updateFaq(id: string, input: Partial<FaqItem>): Promise<FaqItem | null> {
    return mutateDb((db) => {
      const idx = db.faqs.findIndex((f) => f.id === id);
      if (idx === -1) return null;
      db.faqs[idx] = { ...db.faqs[idx], ...input, id };
      return db.faqs[idx];
    });
  },

  async deleteFaq(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.faqs.length;
      db.faqs = db.faqs.filter((f) => f.id !== id);
      return db.faqs.length < before;
    });
  },

  // ==================== MESSAGES ====================
  async getMessages(): Promise<ContactMessage[]> {
    const db = await ensureDbFile();
    return [...db.messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createMessage(input: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>): Promise<ContactMessage> {
    return mutateDb((db) => {
      const item: ContactMessage = {
        ...input,
        id: generateId('msg'),
        status: 'unread',
        createdAt: new Date().toISOString(),
      };
      db.messages.unshift(item);
      return item;
    });
  },

  async updateMessageStatus(id: string, status: MessageStatus): Promise<ContactMessage | null> {
    return mutateDb((db) => {
      const idx = db.messages.findIndex((m) => m.id === id);
      if (idx === -1) return null;
      db.messages[idx] = { ...db.messages[idx], status };
      return db.messages[idx];
    });
  },

  async deleteMessage(id: string): Promise<boolean> {
    return mutateDb((db) => {
      const before = db.messages.length;
      db.messages = db.messages.filter((m) => m.id !== id);
      return db.messages.length < before;
    });
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const db = await ensureDbFile();
    return {
      totalRegistrations: db.ppdb.length,
      pendingRegistrations: db.ppdb.filter((p) => p.status === 'pending').length,
      acceptedRegistrations: db.ppdb.filter((p) => p.status === 'accepted').length,
      totalStudents: db.students.length,
      activeStudents: db.students.filter((s) => s.status === 'aktif').length,
      graduatedStudents: db.students.filter((s) => s.status === 'lulus').length,
      activePrograms: db.programs.filter((p) => p.isOpen).length,
      publishedNews: db.news.filter((n) => n.status === 'published').length,
      totalInstructors: db.instructors.filter((i) => i.status === 'aktif').length,
      totalGallery: db.gallery.length,
      unreadMessages: db.messages.filter((m) => m.status === 'unread').length,
      dataSource: 'local',
    };
  },
};
