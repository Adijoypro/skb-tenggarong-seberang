import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Star, Eye, Edit3, X } from 'lucide-react';
import type { NewsCategory, NewsPost, NewsStatus } from '@/lib/types';
import { formatShortDateId } from '@/lib/utils';
import ImageUploadInput from './ImageUploadInput';

interface Props {
  items: NewsPost[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const CATEGORIES: NewsCategory[] = ['Pengumuman', 'Akademik', 'Pelatihan', 'Prestasi', 'Kegiatan', 'TBM'];

const EMPTY_FORM = {
  title: '',
  category: 'Pengumuman' as NewsCategory,
  excerpt: '',
  content: '',
  coverImage: '/assets/herodepan.webp',
  author: 'Humas SKB',
  status: 'published' as NewsStatus,
  featured: false,
};

export default function NewsTab({ items, onRefresh, onToast }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (post: NewsPost) => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content,
      coverImage: post.coverImage,
      author: post.author,
      status: post.status,
      featured: post.featured,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/news/${editingId}` : '/api/admin/news';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan berita');
      onToast(editingId ? 'Berita berhasil diperbarui.' : 'Berita baru berhasil diterbitkan.');
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan berita.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (post: NewsPost) => {
    const nextStatus: NewsStatus = post.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/admin/news/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      onToast(`Berita diubah menjadi ${nextStatus === 'published' ? 'Terbit' : 'Draft'}.`);
      await onRefresh();
    }
  };

  const handleDelete = async (post: NewsPost) => {
    if (!confirm(`Hapus berita "${post.title}"?`)) return;
    const res = await fetch(`/api/admin/news/${post.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Berita dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Berita & Pengumuman</h2>
          <p className="text-sm text-ink-muted">
            Publikasikan kabar kegiatan, jadwal ujian, atau pengumuman resmi langsung ke halaman publik.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tulis Berita Baru
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {items.map((post) => (
          <div
            key={post.id}
            className="skb-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4 min-w-0">
              <img
                src={post.coverImage}
                alt={post.title}
                className="h-20 w-24 shrink-0 rounded-xl object-cover bg-band"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-bold text-ink">
                    {post.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      post.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {post.status === 'published' ? 'Terbit' : 'Draft'}
                  </span>
                  {post.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 font-bold text-accent-soft-ink">
                      <Star className="h-3 w-3 fill-current" /> Utama
                    </span>
                  )}
                  <span className="text-ink-muted">{formatShortDateId(post.publishedAt)}</span>
                </div>
                <h3 className="mt-1 font-heading text-base font-bold text-ink truncate">{post.title}</h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-ink-secondary">{post.excerpt}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => togglePublish(post)}
                className="rounded-lg border border-line bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
              >
                {post.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
              </button>
              <a
                href={`/berita/${post.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Lihat halaman publik"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-secondary hover:text-ink"
              >
                <Eye className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => openEdit(post)}
                title="Edit berita"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-secondary hover:text-ink cursor-pointer"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(post)}
                title="Hapus berita"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-rose-600 hover:bg-rose-50 dark:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {editingId ? 'Edit Berita' : 'Tulis Berita / Pengumuman Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">Judul *</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as NewsCategory })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as NewsStatus })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                  >
                    <option value="published">Langsung Terbit</option>
                    <option value="draft">Simpan Draft</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">Penulis</label>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                  />
                </div>
              </div>

              <ImageUploadInput
                label="Gambar Sampul Berita"
                value={form.coverImage}
                onChange={(url) => setForm({ ...form, coverImage: url })}
              />

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">Ringkasan *</label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Isi Berita (pisahkan paragraf dengan baris kosong) *
                </label>
                <textarea
                  rows={6}
                  required
                  minLength={20}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-gold-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 rounded accent-gold-500"
                />
                Sematkan sebagai Pengumuman / Berita Utama di Beranda
              </label>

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
                  className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Berita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
