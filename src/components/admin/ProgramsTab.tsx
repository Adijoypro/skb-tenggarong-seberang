import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Edit3, X } from 'lucide-react';
import type { Program, ProgramCategory } from '@/lib/types';
import { getProgramCategoryLabel } from '@/lib/utils';
import ImageUploadInput from './ImageUploadInput';

interface Props {
  items: Program[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const EMPTY_FORM = {
  title: '',
  category: 'vokasi' as ProgramCategory,
  shortDesc: '',
  description: '',
  duration: '3 – 4 Bulan',
  schedule: 'Senin & Rabu • 09.00 – 12.00 WITA',
  quota: 30,
  enrolledCount: 0,
  feeLabel: 'Gratis (Dibiayai APBD)',
  certificateLabel: 'Sertifikat Kompetensi Pelatihan',
  requirementsText: 'Fotokopi KTP / KK\nPas foto 3×4 (2 lembar)',
  curriculumText: 'Materi Dasar & Teori\nPraktik Intensif\nUji Kompetensi',
  imageUrl: '/assets/pelatihankomputer.webp',
  isOpen: true,
  featured: false,
};

export default function ProgramsTab({ items, onRefresh, onToast }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Program) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      category: p.category,
      shortDesc: p.shortDesc,
      description: p.description,
      duration: p.duration,
      schedule: p.schedule,
      quota: p.quota,
      enrolledCount: p.enrolledCount,
      feeLabel: p.feeLabel,
      certificateLabel: p.certificateLabel,
      requirementsText: p.requirements.join('\n'),
      curriculumText: p.curriculumHighlights.join('\n'),
      imageUrl: p.imageUrl,
      isOpen: p.isOpen,
      featured: p.featured,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        category: form.category,
        shortDesc: form.shortDesc,
        description: form.description,
        duration: form.duration,
        schedule: form.schedule,
        quota: Number(form.quota),
        enrolledCount: Number(form.enrolledCount),
        feeLabel: form.feeLabel,
        certificateLabel: form.certificateLabel,
        requirements: form.requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        curriculumHighlights: form.curriculumText.split('\n').map((s) => s.trim()).filter(Boolean),
        imageUrl: form.imageUrl,
        isOpen: form.isOpen,
        featured: form.featured,
      };
      const url = editingId ? `/api/admin/programs/${editingId}` : '/api/admin/programs';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan program');
      onToast(editingId ? 'Program berhasil diperbarui.' : 'Program baru ditambahkan.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan program.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleOpen = async (p: Program) => {
    const res = await fetch(`/api/admin/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isOpen: !p.isOpen }),
    });
    if (res.ok) {
      onToast(`Program "${p.title}" ${!p.isOpen ? 'dibuka' : 'ditutup'}.`);
      await onRefresh();
    }
  };

  const handleDelete = async (p: Program) => {
    if (!confirm(`Hapus program "${p.title}"?`)) return;
    const res = await fetch(`/api/admin/programs/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Program dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Program Belajar & Kuota</h2>
          <p className="text-sm text-ink-muted">
            Kelola katalog program, jadwal, syarat, kuota kursi, dan buka/tutup pendaftaran per kelas.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Program
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((prog) => (
          <div key={prog.id} className="skb-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-bold text-ink">
                  {getProgramCategoryLabel(prog.category)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleOpen(prog)}
                  className={`rounded-full px-2.5 py-0.5 font-bold cursor-pointer ${
                    prog.isOpen
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {prog.isOpen ? 'Dibuka (Klik untuk Tutup)' : 'Ditutup (Klik untuk Buka)'}
                </button>
              </div>
              <h3 className="mt-2 font-heading text-lg font-bold text-ink">{prog.title}</h3>
              <p className="mt-1 text-xs text-ink-secondary">{prog.shortDesc}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-muted">
                <span>Kuota: <strong className="text-ink tabular-nums">{prog.enrolledCount}/{prog.quota}</strong></span>
                <span>•</span>
                <span>{prog.schedule}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => openEdit(prog)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(prog)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {editingId ? 'Edit Program Belajar' : 'Tambah Program Belajar Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Nama Program *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProgramCategory })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                  >
                    <option value="kesetaraan">Pendidikan Kesetaraan</option>
                    <option value="vokasi">Kursus & Vokasi</option>
                    <option value="paud">PAUD Terpadu</option>
                    <option value="literasi">Taman Bacaan (TBM)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Durasi</label>
                  <input
                    type="text"
                    required
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Kuota Maks</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.quota}
                    onChange={(e) => setForm({ ...form, quota: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Sudah Terdaftar</label>
                  <input
                    type="number"
                    min={0}
                    value={form.enrolledCount}
                    onChange={(e) => setForm({ ...form, enrolledCount: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Jadwal Belajar</label>
                  <input
                    type="text"
                    required
                    value={form.schedule}
                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Label Biaya</label>
                  <input
                    type="text"
                    required
                    value={form.feeLabel}
                    onChange={(e) => setForm({ ...form, feeLabel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
              </div>

              <ImageUploadInput
                label="Foto / Ilustrasi Program"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
              />

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Deskripsi Singkat *</label>
                <textarea
                  rows={2}
                  required
                  value={form.shortDesc}
                  onChange={(e) => setForm({ ...form, shortDesc: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Deskripsi Lengkap *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Syarat (1 per baris)</label>
                  <textarea
                    rows={3}
                    value={form.requirementsText}
                    onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Materi Utama (1 per baris)</label>
                  <textarea
                    rows={3}
                    value={form.curriculumText}
                    onChange={(e) => setForm({ ...form, curriculumText: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Program'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
