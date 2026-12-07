import { useState, type FormEvent } from 'react';
import { Plus, Edit3, Trash2, X, CalendarDays, HelpCircle } from 'lucide-react';
import type { CalendarEvent, FaqItem } from '@/lib/types';

interface Props {
  calendar: CalendarEvent[];
  faqs: FaqItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function CalendarFaqTab({ calendar, faqs, onRefresh, onToast }: Props) {
  // Calendar modal state
  const [calModal, setCalModal] = useState(false);
  const [calEditId, setCalEditId] = useState<string | null>(null);
  const [calForm, setCalForm] = useState({
    title: '',
    dateRange: '',
    description: '',
    status: 'upcoming' as CalendarEvent['status'],
    sortOrder: 1,
  });

  // FAQ modal state
  const [faqModal, setFaqModal] = useState(false);
  const [faqEditId, setFaqEditId] = useState<string | null>(null);
  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    sortOrder: 1,
  });

  const [saving, setSaving] = useState(false);

  // Calendar handlers
  const openNewCal = () => {
    setCalEditId(null);
    setCalForm({
      title: '',
      dateRange: '',
      description: '',
      status: 'upcoming',
      sortOrder: calendar.length + 1,
    });
    setCalModal(true);
  };

  const openEditCal = (ev: CalendarEvent) => {
    setCalEditId(ev.id);
    setCalForm({
      title: ev.title,
      dateRange: ev.dateRange,
      description: ev.description,
      status: ev.status,
      sortOrder: ev.sortOrder,
    });
    setCalModal(true);
  };

  const saveCal = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = calEditId ? `/api/admin/calendar/${calEditId}` : '/api/admin/calendar';
      const method = calEditId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(calForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan agenda');
      onToast(calEditId ? 'Agenda kalender diperbarui.' : 'Agenda kalender ditambahkan.');
      setCalModal(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan agenda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCal = async (ev: CalendarEvent) => {
    if (!confirm(`Hapus agenda "${ev.title}"?`)) return;
    const res = await fetch(`/api/admin/calendar/${ev.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Agenda dihapus.');
      await onRefresh();
    }
  };

  // FAQ handlers
  const openNewFaq = () => {
    setFaqEditId(null);
    setFaqForm({ question: '', answer: '', sortOrder: faqs.length + 1 });
    setFaqModal(true);
  };

  const openEditFaq = (f: FaqItem) => {
    setFaqEditId(f.id);
    setFaqForm({ question: f.question, answer: f.answer, sortOrder: f.sortOrder });
    setFaqModal(true);
  };

  const saveFaq = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = faqEditId ? `/api/admin/faqs/${faqEditId}` : '/api/admin/faqs';
      const method = faqEditId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(faqForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan FAQ');
      onToast(faqEditId ? 'FAQ diperbarui.' : 'FAQ baru ditambahkan.');
      setFaqModal(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan FAQ.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteFaq = async (f: FaqItem) => {
    if (!confirm(`Hapus FAQ "${f.question}"?`)) return;
    const res = await fetch(`/api/admin/faqs/${f.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('FAQ dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-10">
      {/* SECTION 1: KALENDER AKADEMIK */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-2xl font-extrabold text-ink">
              <CalendarDays className="h-6 w-6 text-accent" />
              Kalender Akademik
            </h2>
            <p className="text-sm text-ink-muted">Tampil otomatis di halaman Berita & Pengumuman.</p>
          </div>
          <button
            type="button"
            onClick={openNewCal}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Agenda
          </button>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {calendar.map((ev) => (
            <div key={ev.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-ink-muted tabular-nums">#{ev.sortOrder}</span>
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-bold text-accent-soft-ink">
                    {ev.dateRange}
                  </span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                    {ev.status === 'ongoing' ? 'Berlangsung' : ev.status === 'past' ? 'Selesai' : 'Mendatang'}
                  </span>
                </div>
                <h3 className="mt-1 font-heading text-base font-bold text-ink">{ev.title}</h3>
                <p className="text-xs text-ink-secondary">{ev.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditCal(ev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteCal(ev)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: FAQ */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-2xl font-extrabold text-ink">
              <HelpCircle className="h-6 w-6 text-accent" />
              Pertanyaan Umum (FAQ)
            </h2>
            <p className="text-sm text-ink-muted">Tampil otomatis di bagian FAQ Beranda publik.</p>
          </div>
          <button
            type="button"
            onClick={openNewFaq}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah FAQ
          </button>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {faqs.map((f) => (
            <div key={f.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <p className="font-heading text-sm font-bold text-ink">
                  <span className="mr-2 text-ink-muted tabular-nums">#{f.sortOrder}</span>
                  {f.question}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{f.answer}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditFaq(f)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteFaq(f)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar Modal */}
      {calModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card w-full max-w-lg rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {calEditId ? 'Edit Agenda Kalender' : 'Tambah Agenda Kalender'}
              </h3>
              <button type="button" onClick={() => setCalModal(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveCal} className="space-y-4 p-6 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Judul Agenda *</label>
                <input
                  type="text"
                  required
                  value={calForm.title}
                  onChange={(e) => setCalForm({ ...calForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-ink-muted">Waktu / Rentang Tanggal *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Juli – Agustus 2026"
                    value={calForm.dateRange}
                    onChange={(e) => setCalForm({ ...calForm, dateRange: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Urutan</label>
                  <input
                    type="number"
                    min={1}
                    value={calForm.sortOrder}
                    onChange={(e) => setCalForm({ ...calForm, sortOrder: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Status</label>
                <select
                  value={calForm.status}
                  onChange={(e) => setCalForm({ ...calForm, status: e.target.value as CalendarEvent['status'] })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                >
                  <option value="ongoing">Sedang Berlangsung</option>
                  <option value="upcoming">Akan Datang</option>
                  <option value="past">Sudah Selesai</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Deskripsi *</label>
                <textarea
                  rows={3}
                  required
                  value={calForm.description}
                  onChange={(e) => setCalForm({ ...calForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCalModal(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan Agenda'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAQ Modal */}
      {faqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card w-full max-w-lg rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {faqEditId ? 'Edit Pertanyaan Umum (FAQ)' : 'Tambah FAQ Baru'}
              </h3>
              <button type="button" onClick={() => setFaqModal(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveFaq} className="space-y-4 p-6 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Pertanyaan *</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={faqForm.question}
                  onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Jawaban *</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={faqForm.answer}
                  onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Urutan Tampil</label>
                <input
                  type="number"
                  min={1}
                  value={faqForm.sortOrder}
                  onChange={(e) => setFaqForm({ ...faqForm, sortOrder: Number(e.target.value) })}
                  className="mt-1 w-28 rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFaqModal(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
