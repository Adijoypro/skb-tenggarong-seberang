import { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  UserCheck,
  Newspaper,
  GraduationCap,
  Image,
  Users,
  CalendarDays,
  FileDown,
  Inbox,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Database,
} from 'lucide-react';
import type { DashboardStats, SkbDatabase } from '@/lib/types';
import { normalizeThemeId } from '@/lib/themes';
import { formatShortDateId, getPpdbStatusMeta } from '@/lib/utils';
import ThemeSwitcher from '../ThemeSwitcher';
import PpdbTab from './PpdbTab';
import StudentsTab from './StudentsTab';
import NewsTab from './NewsTab';
import ProgramsTab from './ProgramsTab';
import { GalleryTab, InstructorsTab, MessagesTab } from './PeopleGalleryTabs';
import CalendarFaqTab from './CalendarFaqTab';
import DocumentsTestimonialsTab from './DocumentsTestimonialsTab';
import SettingsTab from './SettingsTab';

type TabId =
  | 'overview'
  | 'ppdb'
  | 'students'
  | 'news'
  | 'programs'
  | 'gallery'
  | 'instructors'
  | 'calendar-faq'
  | 'docs-testimonials'
  | 'messages'
  | 'settings';

interface Props {
  initialData: SkbDatabase & { stats: DashboardStats };
  adminName: string;
  adminEmail: string;
}

export default function AdminApp({ initialData, adminName, adminEmail }: Props) {
  const [data, setData] = useState(initialData);
  const [tab, setTab] = useState<TabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshData = async () => {
    const res = await fetch('/api/admin/overview');
    if (res.status === 401) {
      window.location.replace('/login');
      return;
    }
    if (res.ok) {
      const next = await res.json();
      setData(next);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    window.location.replace('/login');
  };

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'overview', label: 'Dasbor Ringkasan', icon: LayoutDashboard },
    { id: 'ppdb', label: 'Pendaftar PPDB', icon: ClipboardList, badge: data.stats.pendingRegistrations },
    { id: 'students', label: 'Siswa & Alumni', icon: UserCheck },
    { id: 'news', label: 'Berita & Info', icon: Newspaper },
    { id: 'programs', label: 'Program & Kuota', icon: GraduationCap },
    { id: 'gallery', label: 'Galeri Media', icon: Image },
    { id: 'instructors', label: 'Pamong & Instruktur', icon: Users },
    { id: 'calendar-faq', label: 'Kalender & FAQ', icon: CalendarDays },
    { id: 'docs-testimonials', label: 'Unduhan & Testimoni', icon: FileDown },
    { id: 'messages', label: 'Pesan Masuk', icon: Inbox, badge: data.stats.unreadMessages },
    { id: 'settings', label: 'Pengaturan & Tema', icon: Settings },
  ];

  const defaultTheme = normalizeThemeId(data.settings.defaultTheme);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Semantic Theme-Synced Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-line-band bg-band text-on-band transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-line-band px-5 py-5">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/assets/logo-mark.png" alt="Logo SKB" className="h-10 w-10 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate font-heading text-sm font-extrabold text-on-band">SKB Admin</p>
              <p className="truncate text-[11px] font-semibold text-on-band-muted">Portal Pengelola</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-band-muted hover:bg-white/10 lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent text-accent-ink font-bold shadow-sm'
                    : 'text-on-band-muted hover:bg-band-elevated hover:text-on-band'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      active ? 'bg-black/20 text-accent-ink' : 'bg-accent text-accent-ink'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-line-band p-4 space-y-2.5">
          <div className="rounded-xl bg-band-elevated px-3 py-2.5 text-xs">
            <p className="font-bold text-on-band truncate">{adminName}</p>
            <p className="text-on-band-muted truncate">{adminEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-line-band bg-band-elevated py-2.5 text-xs font-bold text-on-band hover:bg-rose-600 hover:border-rose-600 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Keluar Sesi
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi admin"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-heading text-sm font-extrabold text-ink sm:text-base">
                {data.settings.schoolName}
              </p>
              <p className="text-[11px] text-ink-muted">Tahun Ajaran {data.settings.academicYear}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-subtle px-3 py-1 text-[11px] font-bold text-ink-secondary">
              <Database className="h-3.5 w-3.5 text-accent" />
              {data.stats.dataSource === 'supabase' ? 'Supabase Postgres' : 'Local JSON DB'}
            </span>
            <ThemeSwitcher defaultTheme={defaultTheme} compact />
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 text-xs font-bold text-ink hover:border-accent transition-colors"
            >
              <span className="hidden sm:inline">Lihat Web Publik</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {toast && (
          <div className="fixed right-4 bottom-4 z-[60]">
            <div
              className={`rounded-xl px-4 py-3 text-xs font-bold shadow-xl ${
                toast.type === 'error'
                  ? 'bg-rose-600 text-white'
                  : 'bg-band text-on-band border border-line-band'
              }`}
            >
              {toast.msg}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {tab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">Ringkasan Operasional</h1>
                <p className="mt-1 text-sm text-ink-muted">
                  Kelola seluruh data PPDB, buku induk siswa, berita, program, galeri, kalender, FAQ, dan tema dari satu pusat kendali.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setTab('ppdb')}
                  className="skb-card skb-card-interactive rounded-2xl p-5 text-left cursor-pointer"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Pendaftar PPDB</p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink tabular-nums">
                    {data.stats.totalRegistrations}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-accent-soft-ink">
                    {data.stats.pendingRegistrations} menunggu verifikasi
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('students')}
                  className="skb-card skb-card-interactive rounded-2xl p-5 text-left cursor-pointer"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Siswa & Alumni</p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink tabular-nums">
                    {data.stats.totalStudents}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {data.stats.activeStudents} aktif • {data.stats.graduatedStudents} lulus
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('news')}
                  className="skb-card skb-card-interactive rounded-2xl p-5 text-left cursor-pointer"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Berita & Program</p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink tabular-nums">
                    {data.stats.publishedNews}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {data.stats.activePrograms} program • {data.stats.totalGallery} galeri
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('messages')}
                  className="skb-card skb-card-interactive rounded-2xl p-5 text-left cursor-pointer"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Pesan Baru</p>
                  <p className="mt-2 font-heading text-3xl font-extrabold text-ink tabular-nums">
                    {data.stats.unreadMessages}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">Total masuk: {data.messages.length} pesan</p>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="skb-card rounded-2xl p-6 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-heading text-lg font-bold text-ink">Pendaftar PPDB Terbaru</h2>
                    <button
                      type="button"
                      onClick={() => setTab('ppdb')}
                      className="text-xs font-bold text-accent-soft-ink hover:underline cursor-pointer"
                    >
                      Kelola Semua →
                    </button>
                  </div>
                  {data.ppdb.length === 0 ? (
                    <p className="py-8 text-center text-sm text-ink-muted">
                      Belum ada pendaftar PPDB masuk.
                    </p>
                  ) : (
                    <div className="divide-y divide-line">
                      {data.ppdb.slice(0, 5).map((item) => {
                        const meta = getPpdbStatusMeta(item.status);
                        return (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                            <div>
                              <p className="font-semibold text-ink">
                                {item.fullName}{' '}
                                <span className="text-xs font-normal text-ink-muted tabular-nums">
                                  ({item.registrationCode})
                                </span>
                              </p>
                              <p className="text-xs text-ink-muted">
                                {item.programTitle} • {formatShortDateId(item.createdAt)}
                              </p>
                            </div>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="skb-card rounded-2xl p-6 lg:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-heading text-lg font-bold text-ink">Keterisian Kuota Program</h2>
                    <button
                      type="button"
                      onClick={() => setTab('programs')}
                      className="text-xs font-bold text-accent-soft-ink hover:underline cursor-pointer"
                    >
                      Atur Kuota →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {data.programs.slice(0, 6).map((prog) => {
                      const pct = prog.quota > 0 ? Math.min(100, Math.round((prog.enrolledCount / prog.quota) * 100)) : 0;
                      return (
                        <div key={prog.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-ink">{prog.title}</span>
                            <span className="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                              {prog.enrolledCount}/{prog.quota}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className={`h-full rounded-full ${pct >= 95 ? 'bg-rose-500' : 'bg-accent'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted">
                    <span>Dokumen Unduhan: <strong className="text-ink">{data.stats.totalDocuments}</strong></span>
                    <span>Testimoni: <strong className="text-ink">{data.stats.totalTestimonials}</strong></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'ppdb' && (
            <PpdbTab
              items={data.ppdb}
              programs={data.programs}
              settings={data.settings}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {tab === 'students' && (
            <StudentsTab
              items={data.students}
              programs={data.programs}
              settings={data.settings}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {tab === 'news' && <NewsTab items={data.news} onRefresh={refreshData} onToast={showToast} />}

          {tab === 'programs' && <ProgramsTab items={data.programs} onRefresh={refreshData} onToast={showToast} />}

          {tab === 'gallery' && <GalleryTab items={data.gallery} onRefresh={refreshData} onToast={showToast} />}

          {tab === 'instructors' && (
            <InstructorsTab items={data.instructors} onRefresh={refreshData} onToast={showToast} />
          )}

          {tab === 'calendar-faq' && (
            <CalendarFaqTab
              calendar={data.calendar}
              faqs={data.faqs}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {tab === 'docs-testimonials' && (
            <DocumentsTestimonialsTab
              documents={data.documents || []}
              testimonials={data.testimonials || []}
              programs={data.programs}
              onRefresh={refreshData}
              onToast={showToast}
            />
          )}

          {tab === 'messages' && <MessagesTab items={data.messages} onRefresh={refreshData} onToast={showToast} />}

          {tab === 'settings' && <SettingsTab settings={data.settings} onRefresh={refreshData} onToast={showToast} />}
        </main>

        <footer className="border-t border-line bg-surface/60 px-4 py-3 text-center text-xs text-ink-muted sm:px-6 sm:text-right">
          Dikembangkan oleh{' '}
          <a
            href="https://adijoyportfolio.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ink hover:text-accent hover:underline transition-colors"
          >
            codejoy | Adi Saputra, S.Kom
          </a>
        </footer>
      </div>
    </div>
  );
}
