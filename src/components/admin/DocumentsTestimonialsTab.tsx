import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  X,
  FileDown,
  Quote,
  Upload,
  Loader2,
  ExternalLink,
  Star,
} from 'lucide-react';
import type { DocumentCategory, Program, PublicDocument, Testimonial } from '@/lib/types';
import { formatShortDateId } from '@/lib/utils';

interface Props {
  documents: PublicDocument[];
  testimonials: Testimonial[];
  programs: Program[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const DOC_CATEGORIES: DocumentCategory[] = [
  'Brosur PPDB',
  'Formulir',
  'Kalender & Jadwal',
  'Panduan',
  'SK & Regulasi',
];

export default function DocumentsTestimonialsTab({
  documents,
  testimonials,
  programs,
  onRefresh,
  onToast,
}: Props) {
  // Documents state
  const [docModal, setDocModal] = useState(false);
  const [docEditId, setDocEditId] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docForm, setDocForm] = useState({
    title: '',
    category: 'Brosur PPDB' as DocumentCategory,
    description: '',
    fileUrl: '',
    fileSize: '',
    published: true,
  });

  // Testimonials state
  const [testiModal, setTestiModal] = useState(false);
  const [testiEditId, setTestiEditId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [testiForm, setTestiForm] = useState({
    name: '',
    role: 'Alumni Paket C',
    programName: programs[0]?.title || 'Pendidikan Kesetaraan (Paket A, B & C)',
    graduationYear: String(new Date().getFullYear()),
    quote: '',
    photoUrl: '',
    featured: false,
    published: true,
  });

  const [saving, setSaving] = useState(false);

  // ==================== DOCUMENT HANDLERS ====================
  const openNewDoc = () => {
    setDocEditId(null);
    setDocForm({
      title: '',
      category: 'Brosur PPDB',
      description: '',
      fileUrl: '',
      fileSize: '',
      published: true,
    });
    setDocModal(true);
  };

  const openEditDoc = (doc: PublicDocument) => {
    setDocEditId(doc.id);
    setDocForm({
      title: doc.title,
      category: doc.category,
      description: doc.description,
      fileUrl: doc.fileUrl,
      fileSize: doc.fileSize,
      published: doc.published,
    });
    setDocModal(true);
  };

  const handleUploadDocumentFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('kind', 'document');
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah dokumen');
      setDocForm((prev) => ({
        ...prev,
        fileUrl: data.url,
        fileSize: data.fileSize || prev.fileSize,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
      }));
      onToast('File dokumen berhasil diunggah.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.', 'error');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const saveDoc = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = docEditId ? `/api/admin/documents/${docEditId}` : '/api/admin/documents';
      const method = docEditId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(docForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan dokumen');
      onToast(docEditId ? 'Dokumen diperbarui.' : 'Dokumen publik berhasil ditambahkan.');
      setDocModal(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteDoc = async (doc: PublicDocument) => {
    if (!confirm(`Hapus dokumen "${doc.title}"?`)) return;
    const res = await fetch(`/api/admin/documents/${doc.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Dokumen dihapus.');
      await onRefresh();
    }
  };

  // ==================== TESTIMONIAL HANDLERS ====================
  const openNewTesti = () => {
    setTestiEditId(null);
    setTestiForm({
      name: '',
      role: 'Alumni',
      programName: programs[0]?.title || 'Pendidikan Kesetaraan (Paket A, B & C)',
      graduationYear: String(new Date().getFullYear()),
      quote: '',
      photoUrl: '',
      featured: false,
      published: true,
    });
    setTestiModal(true);
  };

  const openEditTesti = (item: Testimonial) => {
    setTestiEditId(item.id);
    setTestiForm({
      name: item.name,
      role: item.role,
      programName: item.programName,
      graduationYear: item.graduationYear,
      quote: item.quote,
      photoUrl: item.photoUrl,
      featured: item.featured,
      published: item.published,
    });
    setTestiModal(true);
  };

  const handleUploadPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah foto');
      setTestiForm((prev) => ({ ...prev, photoUrl: data.url }));
      onToast('Foto profil testimoni berhasil diunggah.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengunggah foto.', 'error');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const saveTesti = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = testiEditId ? `/api/admin/testimonials/${testiEditId}` : '/api/admin/testimonials';
      const method = testiEditId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testiForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan testimoni');
      onToast(testiEditId ? 'Testimoni diperbarui.' : 'Testimoni baru ditambahkan.');
      setTestiModal(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan testimoni.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteTesti = async (item: Testimonial) => {
    if (!confirm(`Hapus testimoni dari "${item.name}"?`)) return;
    const res = await fetch(`/api/admin/testimonials/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Testimoni dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-10">
      {/* SECTION 1: PUSAT UNDUHAN DOKUMEN */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-2xl font-extrabold text-ink">
              <FileDown className="h-6 w-6 text-accent" />
              Pusat Unduhan Dokumen
            </h2>
            <p className="text-sm text-ink-muted">
              Kelola Brosur PPDB, Formulir PDF, Kalender Akademik, dan Panduan. Tampil otomatis di <code>/unduhan</code> &amp; <code>/informasi#unduhan</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewDoc}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Dokumen
          </button>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {documents.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Belum ada dokumen unduhan. Klik <strong>Tambah Dokumen</strong> untuk mengunggah brosur PPDB atau formulir PDF.
            </div>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-bold text-accent-soft-ink">
                      {doc.category}
                    </span>
                    {doc.fileSize && <span className="font-mono text-ink-muted">{doc.fileSize}</span>}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        doc.published
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {doc.published ? 'Publik' : 'Draft'}
                    </span>
                    <span className="text-ink-muted">• {formatShortDateId(doc.updatedAt)}</span>
                  </div>
                  <h3 className="mt-1 font-heading text-base font-bold text-ink">{doc.title}</h3>
                  {doc.description && <p className="text-xs text-ink-secondary">{doc.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink hover:border-accent"
                    title="Buka file"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEditDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDoc(doc)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 cursor-pointer"
                    title="Hapus dokumen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECTION 2: TESTIMONI ALUMNI & WARGA BELAJAR */}
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="inline-flex items-center gap-2 font-heading text-2xl font-extrabold text-ink">
              <Quote className="h-6 w-6 text-accent" />
              Testimoni Alumni &amp; Warga Belajar
            </h2>
            <p className="text-sm text-ink-muted">
              Cerita nyata lulusan dan peserta kursus. Seksi testimoni muncul otomatis di Beranda &amp; Profil begitu minimal 1 testimoni dipublikasikan.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewTesti}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Testimoni
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {testimonials.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
              Belum ada testimoni alumni. Tambahkan kisah lulusan Paket A/B/C atau peserta pelatihan vokasi untuk meningkatkan kepercayaan masyarakat.
            </div>
          ) : (
            testimonials.map((item) => (
              <div key={item.id} className="skb-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.name}
                          className="h-11 w-11 shrink-0 rounded-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-band font-heading text-sm font-extrabold text-on-band">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold text-ink flex items-center gap-1.5">
                          {item.name}
                          {item.featured && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {item.role} • {item.programName} {item.graduationYear ? `(${item.graduationYear})` : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                        item.published
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {item.published ? 'Tampil' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-ink-secondary">“{item.quote}”</p>
                </div>

                <div className="mt-4 flex justify-end gap-1.5 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => openEditTesti(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTesti(item)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Document Modal */}
      {docModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {docEditId ? 'Edit Dokumen Unduhan' : 'Tambah Dokumen Unduhan'}
              </h3>
              <button type="button" onClick={() => setDocModal(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveDoc} className="space-y-4 p-6 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Upload File (PDF / Word / Excel / Gambar maks 8MB)</label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-surface-subtle px-4 py-3 text-xs font-bold text-ink hover:border-accent">
                  {uploadingDoc ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4 text-accent" />}
                  {uploadingDoc ? 'Mengunggah file...' : 'Pilih File dari Perangkat'}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                    disabled={uploadingDoc}
                    onChange={handleUploadDocumentFile}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Judul Dokumen *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  placeholder="Contoh: Brosur PPDB SKB TA 2026/2027"
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Kategori</label>
                  <select
                    value={docForm.category}
                    onChange={(e) => setDocForm({ ...docForm, category: e.target.value as DocumentCategory })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Ukuran File (Opsional)</label>
                  <input
                    type="text"
                    value={docForm.fileSize}
                    onChange={(e) => setDocForm({ ...docForm, fileSize: e.target.value })}
                    placeholder="Contoh: 1.4 MB • PDF"
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">URL File / Tautan Google Drive *</label>
                <input
                  type="text"
                  required
                  value={docForm.fileUrl}
                  onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })}
                  placeholder="Otomatis terisi saat upload, atau tempel tautan eksternal"
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={docForm.description}
                  onChange={(e) => setDocForm({ ...docForm, description: e.target.value })}
                  placeholder="Informasi singkat isi dokumen..."
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={docForm.published}
                  onChange={(e) => setDocForm({ ...docForm, published: e.target.checked })}
                  className="h-4 w-4 accent-accent"
                />
                Tampilkan di halaman publik (/unduhan)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDocModal(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving || uploadingDoc} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Testimonial Modal */}
      {testiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl">
            <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-ink">
                {testiEditId ? 'Edit Testimoni Alumni' : 'Tambah Testimoni Alumni'}
              </h3>
              <button type="button" onClick={() => setTestiModal(false)} className="text-ink-muted cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveTesti} className="space-y-4 p-6 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Nama Alumni / Peserta *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={testiForm.name}
                    onChange={(e) => setTestiForm({ ...testiForm, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Status / Profesi Saat Ini *</label>
                  <input
                    type="text"
                    required
                    value={testiForm.role}
                    onChange={(e) => setTestiForm({ ...testiForm, role: e.target.value })}
                    placeholder="Contoh: Staf Admin / Wirausaha Jahit"
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-ink-muted">Program yang Diikuti *</label>
                  <input
                    type="text"
                    required
                    list="skb-program-list"
                    value={testiForm.programName}
                    onChange={(e) => setTestiForm({ ...testiForm, programName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                  <datalist id="skb-program-list">
                    {programs.map((p) => (
                      <option key={p.id} value={p.title} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Tahun Lulus</label>
                  <input
                    type="text"
                    value={testiForm.graduationYear}
                    onChange={(e) => setTestiForm({ ...testiForm, graduationYear: e.target.value })}
                    placeholder="2025"
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Kutipan Testimoni *</label>
                <textarea
                  rows={4}
                  required
                  minLength={15}
                  value={testiForm.quote}
                  onChange={(e) => setTestiForm({ ...testiForm, quote: e.target.value })}
                  placeholder="Tulis pengalaman belajar & manfaat nyata setelah lulus dari SKB..."
                  className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-ink-muted">Foto Profil (Opsional)</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={testiForm.photoUrl}
                    onChange={(e) => setTestiForm({ ...testiForm, photoUrl: e.target.value })}
                    placeholder="Kosongkan untuk avatar inisial otomatis"
                    className="flex-1 rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-xs text-ink"
                  />
                  <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface-subtle px-3 text-xs font-bold text-ink hover:border-accent">
                    {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Upload
                    <input type="file" accept="image/*" disabled={uploadingPhoto} onChange={handleUploadPhoto} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={testiForm.published}
                    onChange={(e) => setTestiForm({ ...testiForm, published: e.target.checked })}
                    className="h-4 w-4 accent-accent"
                  />
                  Tampilkan di Web Publik
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={testiForm.featured}
                    onChange={(e) => setTestiForm({ ...testiForm, featured: e.target.checked })}
                    className="h-4 w-4 accent-accent"
                  />
                  Tandai Pilihan Utama
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTestiModal(false)} className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={saving || uploadingPhoto} className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink cursor-pointer">
                  {saving ? 'Menyimpan...' : 'Simpan Testimoni'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
