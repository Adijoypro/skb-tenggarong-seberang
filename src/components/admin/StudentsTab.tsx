import { useState, type FormEvent } from 'react';
import { Plus, Download, Search, Edit3, Trash2, X } from 'lucide-react';
import type { Program, Student, StudentStatus } from '@/lib/types';

interface Props {
  items: Student[];
  programs: Program[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const STATUS_META: Record<StudentStatus, { label: string; cls: string }> = {
  aktif: {
    label: 'Siswa Aktif',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  lulus: {
    label: 'Lulus / Alumni',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  },
  cuti: {
    label: 'Cuti',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  nonaktif: {
    label: 'Nonaktif',
    cls: 'bg-surface-subtle text-ink-muted',
  },
};

export default function StudentsTab({ items, programs, onRefresh, onToast }: Props) {
  const [filterStatus, setFilterStatus] = useState<'all' | StudentStatus>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const defaultProgram = programs[0];
  const [form, setForm] = useState({
    nis: '',
    fullName: '',
    nik: '',
    gender: 'L' as 'L' | 'P',
    phone: '',
    programId: defaultProgram?.id || '',
    programTitle: defaultProgram?.title || 'Kursus Komputer & Literasi Digital',
    cohortYear: String(new Date().getFullYear()),
    status: 'aktif' as StudentStatus,
    notes: '',
  });

  const filtered = items.filter((item) => {
    const matchStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchQ =
      !query.trim() ||
      `${item.nis} ${item.fullName} ${item.nik} ${item.programTitle} ${item.cohortYear}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
    return matchStatus && matchQ;
  });

  const openNew = () => {
    setEditingId(null);
    const year = String(new Date().getFullYear());
    const nextSeq = String(items.length + 1).padStart(3, '0');
    setForm({
      nis: `${year}-${nextSeq}`,
      fullName: '',
      nik: '',
      gender: 'L',
      phone: '',
      programId: programs[0]?.id || '',
      programTitle: programs[0]?.title || '',
      cohortYear: year,
      status: 'aktif',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditingId(s.id);
    setForm({
      nis: s.nis,
      fullName: s.fullName,
      nik: s.nik,
      gender: s.gender,
      phone: s.phone,
      programId: s.programId,
      programTitle: s.programTitle,
      cohortYear: s.cohortYear,
      status: s.status,
      notes: s.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/students/${editingId}` : '/api/admin/students';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data siswa');
      onToast(editingId ? 'Data warga belajar diperbarui.' : 'Warga belajar baru ditambahkan.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan data.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s: Student) => {
    if (!confirm(`Hapus data ${s.fullName} (NIS: ${s.nis})?`)) return;
    const res = await fetch(`/api/admin/students/${s.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Data siswa dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Warga Belajar & Alumni</h2>
          <p className="text-sm text-ink-muted">
            Kelola buku induk siswa aktif, kelulusan alumni, angkatan, dan ekspor rekap CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/students/export"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-bold text-ink hover:border-accent transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Warga Belajar
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'aktif', 'lulus', 'cuti', 'nonaktif'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                filterStatus === st
                  ? 'bg-accent text-accent-ink'
                  : 'border border-line bg-surface text-ink-secondary hover:border-accent'
              }`}
            >
              {st === 'all' ? `Semua (${items.length})` : STATUS_META[st].label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari NIS, nama, program..."
            className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="skb-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3.5">NIS / Angkatan</th>
                <th className="px-4 py-3.5">Warga Belajar</th>
                <th className="px-4 py-3.5">Program</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-muted">
                    Belum ada data siswa pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-heading font-bold text-ink tabular-nums">{s.nis}</p>
                      <p className="text-xs text-ink-muted">Angkatan {s.cohortYear}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{s.fullName}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {s.gender === 'L' ? 'Laki-laki' : 'Perempuan'} • {s.phone || '-'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{s.programTitle}</p>
                      {s.notes && <p className="text-xs text-ink-muted line-clamp-1">{s.notes}</p>}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_META[s.status].cls}`}>
                        {STATUS_META[s.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          title="Hapus"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 hover:bg-rose-50 dark:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {editingId ? 'Edit Data Warga Belajar' : 'Tambah Warga Belajar / Alumni'}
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
                  <label className="block text-xs font-bold uppercase text-ink-muted">NIS / Nomor Induk *</label>
                  <input
                    type="text"
                    required
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Tahun Angkatan *</label>
                  <input
                    type="text"
                    required
                    value={form.cohortYear}
                    onChange={(e) => setForm({ ...form, cohortYear: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">NIK</label>
                  <input
                    type="text"
                    value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">L/P</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">WhatsApp</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Program Belajar *</label>
                  <select
                    value={form.programId}
                    onChange={(e) => {
                      const prog = programs.find((p) => p.id === e.target.value);
                      setForm({
                        ...form,
                        programId: e.target.value,
                        programTitle: prog?.title || form.programTitle,
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink"
                  >
                    <option value="aktif">Siswa Aktif</option>
                    <option value="lulus">Lulus / Alumni</option>
                    <option value="cuti">Cuti</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Catatan</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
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
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
