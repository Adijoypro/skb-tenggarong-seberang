import { useState, type FormEvent } from 'react';
import {
  Plus,
  Download,
  Search,
  Edit3,
  Trash2,
  X,
  CreditCard,
  Award,
  Link2,
  Sparkles,
} from 'lucide-react';
import { generateQrMatrix, qrMatrixToSvgPath } from '@/lib/qr';
import type { Program, SiteSettings, Student, StudentStatus } from '@/lib/types';

interface Props {
  items: Student[];
  programs: Program[];
  settings: SiteSettings;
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

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildInlineQrSvg(value: string, px = 74): string {
  try {
    const matrix = generateQrMatrix(value);
    const { viewBox, path } = qrMatrixToSvgPath(matrix, 2);
    return `<svg width="${px}" height="${px}" viewBox="${viewBox}" shape-rendering="crispEdges" style="display:block;background:#fff;border-radius:6px;padding:2px"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#09090b"/></svg>`;
  } catch {
    return '';
  }
}

export default function StudentsTab({ items, programs, settings, onRefresh, onToast }: Props) {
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
    certificateNumber: '',
    graduationDate: '',
    notes: '',
  });

  const filtered = items.filter((item) => {
    const matchStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchQ =
      !query.trim() ||
      `${item.nis} ${item.certificateNumber || ''} ${item.fullName} ${item.nik} ${item.programTitle} ${item.cohortYear}`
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
      certificateNumber: '',
      graduationDate: '',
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
      certificateNumber: s.certificateNumber || '',
      graduationDate: s.graduationDate || '',
      notes: s.notes,
    });
    setModalOpen(true);
  };

  const generateCertNumber = () => {
    const year = form.cohortYear || String(new Date().getFullYear());
    const usedCount = items.filter((s) => Boolean(s.certificateNumber)).length + 1;
    const seq = String(usedCount).padStart(3, '0');
    setForm((prev) => ({
      ...prev,
      certificateNumber: `SKB-TGRS/${year}/${seq}`,
      graduationDate: prev.graduationDate || new Date().toISOString().slice(0, 10),
    }));
  };

  const copyVerifyLink = async (s: Student) => {
    const code = s.certificateNumber || s.nis;
    const url = `${window.location.origin}/verifikasi?q=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      onToast(`Link verifikasi ${s.fullName} (${code}) tersalin!`);
    } catch {
      onToast(url);
    }
  };

  const openPrintIdCards = (targets: Student[]) => {
    if (targets.length === 0) {
      onToast('Tidak ada data warga belajar untuk dicetak.', 'error');
      return;
    }
    const win = window.open('', '_blank', 'width=980,height=760');
    if (!win) {
      onToast('Izinkan pop-up browser untuk mencetak Kartu Warga Belajar.', 'error');
      return;
    }

    const origin = window.location.origin;
    const akred = settings.accreditation || 'Akreditasi A';

    const cardsHtml = targets
      .map((s) => {
        const verifyCode = s.certificateNumber || s.nis;
        const verifyUrl = `${origin}/verifikasi?q=${encodeURIComponent(verifyCode)}`;
        const qrSvg = buildInlineQrSvg(verifyUrl, 68);
        const isTbm = /tbm|taman bacaan/i.test(s.programTitle);
        const cardTitle = isTbm ? 'KARTU ANGGOTA TBM' : 'KARTU WARGA BELAJAR';
        const statusLabel = STATUS_META[s.status]?.label || 'Aktif';

        return `
        <div class="id-card">
          <div class="card-stripe"></div>
          <div class="card-head">
            <img src="${origin}/assets/logo-mark.png" alt="Logo SKB" class="card-logo" />
            <div class="card-org">
              <div class="card-kind">${escapeHtml(cardTitle)}</div>
              <div class="card-school">${escapeHtml(settings.schoolName)}</div>
              <div class="card-sub">SPNF Negeri Kukar • ${escapeHtml(akred)}</div>
            </div>
          </div>
          <div class="card-body">
            <div class="card-info">
              <div class="c-name">${escapeHtml(s.fullName)}</div>
              <div class="c-nis">NIS: ${escapeHtml(s.nis)} &nbsp;•&nbsp; Angkatan ${escapeHtml(s.cohortYear)}</div>
              <div class="c-prog">${escapeHtml(s.programTitle)}</div>
              ${
                s.certificateNumber
                  ? `<div class="c-cert">No. Sertifikat: ${escapeHtml(s.certificateNumber)}</div>`
                  : `<div class="c-status">${escapeHtml(statusLabel)}</div>`
              }
            </div>
            <div class="card-qr">
              ${qrSvg}
              <div class="qr-lbl">SCAN VERIFIKASI</div>
            </div>
          </div>
          <div class="card-foot">
            <span>${escapeHtml(settings.shortName || 'SKB Kukar')}</span>
            <span>skbtenggarongseberang.vercel.app/verifikasi</span>
          </div>
        </div>`;
      })
      .join('');

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Cetak Kartu Warga Belajar — ${escapeHtml(settings.schoolName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f4f4f5; color: #09090b; padding: 18px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .toolbar { max-width: 190mm; margin: 0 auto 14px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .btn { padding: 8px 16px; border: 0; border-radius: 8px; font-weight: 700; font-size: 12px; cursor: pointer; background: #09090b; color: #fff; }
    .btn.sec { background: #52525b; }
    .sheet { max-width: 186mm; margin: 0 auto; display: grid; grid-template-columns: repeat(2, 88mm); gap: 8mm; justify-content: center; }
    .id-card {
      width: 88mm; height: 55mm; background: #ffffff; border: 1px solid #d4d4d8; border-radius: 4mm;
      overflow: hidden; display: flex; flex-direction: column; justify-content: space-between;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08); page-break-inside: avoid; break-inside: avoid; position: relative;
    }
    .card-stripe { height: 2mm; background: linear-gradient(90deg, #0284c7 0%, #0ea5e9 55%, #059669 100%); }
    .card-head { display: flex; align-items: center; gap: 7px; padding: 6px 10px 5px; background: #09090b; color: #fff; }
    .card-logo { width: 28px; height: 28px; object-fit: contain; flex-shrink: 0; }
    .card-kind { font-family: Consolas, monospace; font-size: 7px; font-weight: 700; letter-spacing: 0.12em; color: #7dd3fc; }
    .card-school { font-size: 10.5px; font-weight: 800; line-height: 1.15; }
    .card-sub { font-size: 7.5px; color: #d4d4d8; }
    .card-body { flex: 1; padding: 7px 10px 4px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .card-info { min-width: 0; flex: 1; }
    .c-name { font-size: 12px; font-weight: 800; color: #09090b; line-height: 1.2; margin-bottom: 3px; }
    .c-nis { font-family: Consolas, monospace; font-size: 8px; font-weight: 700; color: #0369a1; margin-bottom: 4px; }
    .c-prog { font-size: 8.5px; font-weight: 600; color: #27272a; line-height: 1.3; margin-bottom: 4px; }
    .c-cert { display: inline-block; font-family: Consolas, monospace; font-size: 7px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .c-status { display: inline-block; font-family: Consolas, monospace; font-size: 7.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: #e0f2fe; color: #0369a1; }
    .card-qr { text-align: center; flex-shrink: 0; }
    .qr-lbl { font-family: Consolas, monospace; font-size: 6px; font-weight: 700; color: #52525b; margin-top: 2px; }
    .card-foot { display: flex; justify-content: space-between; padding: 3px 10px; border-top: 1px solid #e4e4e7; background: #fafaf9; font-family: Consolas, monospace; font-size: 6.5px; color: #52525b; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .id-card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Pratinjau Kartu Identitas (${targets.length} Kartu — Ukuran Standar CR80)</strong></div>
    <div style="display:flex;gap:8px">
      <button class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
      <button class="btn sec" onclick="window.close()">Tutup</button>
    </div>
  </div>
  <div class="sheet">${cardsHtml}</div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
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
          <h2 className="font-heading text-2xl font-extrabold text-ink">Warga Belajar &amp; Alumni</h2>
          <p className="text-sm text-ink-muted">
            Kelola buku induk, nomor sertifikat verifikasi QR (<code>/verifikasi</code>), cetak Kartu ID CR80, dan export CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openPrintIdCards(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-accent disabled:opacity-50 transition-colors cursor-pointer"
          >
            <CreditCard className="h-4 w-4 text-accent" />
            Cetak Kartu ({filtered.length})
          </button>
          <a
            href="/api/admin/students/export"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-accent transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors cursor-pointer"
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
            placeholder="Cari NIS, no. sertifikat, nama..."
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
                <th className="px-4 py-3.5">NIS / Sertifikat</th>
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
                      {s.certificateNumber && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <Award className="h-3 w-3" />
                          {s.certificateNumber}
                        </span>
                      )}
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
                          onClick={() => openPrintIdCards([s])}
                          title="Cetak Kartu ID + QR Verifikasi"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-accent-soft-ink hover:border-accent cursor-pointer"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyVerifyLink(s)}
                          title="Salin Link Verifikasi (/verifikasi)"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-emerald-600 hover:border-accent dark:text-emerald-400 cursor-pointer"
                        >
                          <Link2 className="h-4 w-4" />
                        </button>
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

              {/* Certificate Verification Section */}
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <Award className="h-4 w-4" />
                    Sertifikat &amp; Verifikasi Online (/verifikasi)
                  </p>
                  <button
                    type="button"
                    onClick={generateCertNumber}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-surface px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    Buat No. Otomatis
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-ink">Nomor Sertifikat / SKL (Opsional)</label>
                    <input
                      type="text"
                      value={form.certificateNumber}
                      onChange={(e) => setForm({ ...form, certificateNumber: e.target.value })}
                      placeholder="Misal: SKB-TGRS/2026/001"
                      className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink">Tanggal Lulus / Terbit (Opsional)</label>
                    <input
                      type="date"
                      value={form.graduationDate}
                      onChange={(e) => setForm({ ...form, graduationDate: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                    />
                  </div>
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
