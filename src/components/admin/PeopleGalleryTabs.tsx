import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Edit3, Mail, CheckCheck, X } from 'lucide-react';
import type {
  ContactMessage,
  GalleryCategory,
  GalleryItem,
  Instructor,
  InstructorStatus,
} from '@/lib/types';
import { formatShortDateId } from '@/lib/utils';
import ImageUploadInput from './ImageUploadInput';

interface CommonProps {
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

/* =========================================================================
   GALERI MEDIA — FULL CRUD (Create, Read, Edit Modal, Delete, Upload Foto)
   ========================================================================= */
export function GalleryTab({ items, onRefresh, onToast }: CommonProps & { items: GalleryItem[] }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: 'Kegiatan' as GalleryCategory,
    imageUrl: '/assets/herodepan.webp',
    caption: '',
    eventDate: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm({
      title: '',
      category: 'Kegiatan',
      imageUrl: '/assets/herodepan.webp',
      caption: '',
      eventDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (item: GalleryItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      imageUrl: item.imageUrl,
      caption: item.caption || '',
      eventDate: item.eventDate || new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/gallery/${editingId}` : '/api/admin/gallery';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan foto');
      onToast(editingId ? 'Dokumentasi galeri diperbarui.' : 'Foto baru ditambahkan ke galeri publik.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan foto.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    if (!confirm(`Hapus foto "${item.title}"?`)) return;
    const res = await fetch(`/api/admin/gallery/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Foto dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Galeri Dokumentasi</h2>
          <p className="text-sm text-ink-muted">Unggah, edit, dan kelola dokumentasi kegiatan resmi SKB.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Foto Baru
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="skb-card overflow-hidden rounded-2xl">
            <div className="relative aspect-[4/3] bg-band">
              <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-band/85 px-2.5 py-0.5 text-[11px] font-bold text-on-band">
                {item.category}
              </span>
              <div className="absolute right-3 top-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  title="Edit foto"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink shadow hover:bg-accent hover:text-accent-ink cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  title="Hapus foto"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-heading text-sm font-bold text-ink">{item.title}</h3>
              {item.caption && <p className="mt-1 text-xs text-ink-secondary line-clamp-2">{item.caption}</p>}
              {item.eventDate && <p className="mt-2 text-[11px] text-ink-muted">{item.eventDate}</p>}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card w-full max-w-lg rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {editingId ? 'Edit Dokumentasi Galeri' : 'Tambah Foto Galeri'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Judul Foto *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink"
                  >
                    <option value="Pelatihan">Pelatihan</option>
                    <option value="Kegiatan">Kegiatan</option>
                    <option value="PAUD">PAUD</option>
                    <option value="TBM">TBM</option>
                    <option value="Fasilitas">Fasilitas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink"
                  />
                </div>
              </div>

              <ImageUploadInput
                label="Gambar / Foto *"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
              />

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Keterangan Singkat</label>
                <textarea
                  rows={2}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan Foto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   PAMONG & INSTRUKTUR — FULL CRUD (Create, Read, Edit Modal, Delete, Upload)
   ========================================================================= */
export function InstructorsTab({ items, onRefresh, onToast }: CommonProps & { items: Instructor[] }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    role: 'Instruktur Vokasi',
    specialization: '',
    nipOrId: '-',
    phone: '',
    email: '',
    status: 'aktif' as InstructorStatus,
    bio: '',
    photoUrl: '',
  });
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm({
      name: '',
      role: 'Instruktur Vokasi',
      specialization: '',
      nipOrId: '-',
      phone: '',
      email: '',
      status: 'aktif',
      bio: '',
      photoUrl: '',
    });
    setModalOpen(true);
  };

  const openEdit = (inst: Instructor) => {
    setEditingId(inst.id);
    setForm({
      name: inst.name,
      role: inst.role,
      specialization: inst.specialization,
      nipOrId: inst.nipOrId || '-',
      phone: inst.phone || '',
      email: inst.email || '',
      status: inst.status,
      bio: inst.bio || '',
      photoUrl: inst.photoUrl || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/instructors/${editingId}` : '/api/admin/instructors';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan instruktur');
      onToast(editingId ? 'Data pendidik diperbarui.' : 'Pendidik baru berhasil ditambahkan.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan instruktur.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (inst: Instructor) => {
    if (!confirm(`Hapus data ${inst.name}?`)) return;
    const res = await fetch(`/api/admin/instructors/${inst.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Data instruktur dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Pamong Belajar & Instruktur</h2>
          <p className="text-sm text-ink-muted">Kelola profil pendidik yang tampil otomatis di halaman Profil Lembaga.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Pendidik
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((inst) => (
          <div key={inst.id} className="skb-card flex flex-col justify-between gap-4 rounded-2xl p-5">
            <div className="flex items-start gap-3.5">
              {inst.photoUrl ? (
                <img
                  src={inst.photoUrl}
                  alt={inst.name}
                  className="h-12 w-12 shrink-0 rounded-full object-cover object-top border border-line"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-band font-heading text-sm font-bold text-on-band">
                  {inst.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent-soft-ink">
                    {inst.role}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      inst.status === 'aktif'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {inst.status}
                  </span>
                </div>
                <h3 className="mt-1.5 font-heading text-base font-bold text-ink truncate">{inst.name}</h3>
                <p className="text-xs font-semibold text-ink-muted">{inst.specialization}</p>
                <p className="mt-1.5 text-xs text-ink-secondary">{inst.phone || '-'} • {inst.email || '-'}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => openEdit(inst)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(inst)}
                title="Hapus"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 hover:bg-rose-50 dark:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {editingId ? 'Edit Data Pendidik' : 'Tambah Pamong / Instruktur Baru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Nama Lengkap + Gelar *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Jabatan *</label>
                  <input
                    type="text"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Bidang Keahlian *</label>
                  <input
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as InstructorStatus })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  >
                    <option value="aktif">Aktif (Tampil di Profil)</option>
                    <option value="cuti">Cuti</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">NIP / ID</label>
                  <input
                    type="text"
                    value={form.nipOrId}
                    onChange={(e) => setForm({ ...form, nipOrId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">No. Telepon</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2 text-ink"
                  />
                </div>
              </div>

              <ImageUploadInput
                label="Foto Profil (Opsional)"
                value={form.photoUrl}
                onChange={(url) => setForm({ ...form, photoUrl: url })}
                placeholder="Kosongkan untuk avatar inisial otomatis"
              />

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Bio Singkat</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan Pendidik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   KOTAK MASUK PESAN
   ========================================================================= */
export function MessagesTab({ items, onRefresh, onToast }: CommonProps & { items: ContactMessage[] }) {
  const markStatus = async (msg: ContactMessage, status: 'read' | 'replied') => {
    const res = await fetch(`/api/admin/messages/${msg.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onToast('Status pesan diperbarui.');
      await onRefresh();
    }
  };

  const handleDelete = async (msg: ContactMessage) => {
    if (!confirm(`Hapus pesan dari ${msg.name}?`)) return;
    const res = await fetch(`/api/admin/messages/${msg.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Pesan dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-ink">Kotak Masuk Pesan</h2>
        <p className="text-sm text-ink-muted">Pesan yang dikirim pengunjung dari halaman Kontak & Informasi.</p>
      </div>

      {items.length === 0 ? (
        <div className="skb-card rounded-2xl p-10 text-center text-sm text-ink-muted">
          Belum ada pesan masuk.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((msg) => (
            <div
              key={msg.id}
              className={`skb-card rounded-2xl p-5 ${msg.status === 'unread' ? 'border-l-4 border-l-accent' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-ink">{msg.name}</h3>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-bold text-ink-secondary">
                      {msg.subject}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        msg.status === 'unread'
                          ? 'bg-accent-soft text-accent-soft-ink'
                          : msg.status === 'replied'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {msg.status === 'unread' ? 'Baru' : msg.status === 'replied' ? 'Dibalas' : 'Dibaca'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {msg.email} {msg.phone ? `• ${msg.phone}` : ''} • {formatShortDateId(msg.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                    onClick={() => markStatus(msg, 'replied')}
                    className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-extrabold text-accent-ink hover:bg-accent-hover"
                  >
                    <Mail className="h-3.5 w-3.5" /> Balas Email
                  </a>
                  {msg.status === 'unread' && (
                    <button
                      type="button"
                      onClick={() => markStatus(msg, 'read')}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Tandai Dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(msg)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{msg.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
