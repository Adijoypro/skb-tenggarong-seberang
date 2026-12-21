import { useState, type FormEvent } from 'react';
import {
  Download,
  Search,
  MessageCircle,
  Trash2,
  Edit3,
  Plus,
  UserCheck,
  X,
  Printer,
  FileText,
  BarChart3,
} from 'lucide-react';
import type { PpdbRegistration, PpdbStatus, Program, SiteSettings } from '@/lib/types';
import { buildWhatsappLink, formatDateId, formatShortDateId, getPpdbStatusMeta } from '@/lib/utils';

interface Props {
  items: PpdbRegistration[];
  programs: Program[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const EDUCATION_OPTIONS = [
  'Belum / Tidak Tamat SD',
  'SD / Paket A',
  'SMP / Paket B',
  'SMA / SMK / Paket C',
  'Diploma / Sarjana',
  'Anak Usia Dini (PAUD)',
];

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export default function PpdbTab({ items, programs, settings, onRefresh, onToast }: Props) {
  const [filterStatus, setFilterStatus] = useState<'all' | PpdbStatus>('all');
  const [filterProgram, setFilterProgram] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<PpdbRegistration | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    nik: '',
    birthDate: '2002-01-01',
    gender: 'L' as 'L' | 'P',
    phone: '',
    email: '',
    address: '',
    lastEducation: 'SMP / Paket B',
    programId: programs[0]?.id || '',
    notes: '',
    status: 'pending' as PpdbStatus,
    adminNote: '',
  });

  const filtered = items.filter((item) => {
    const matchStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchProgram = filterProgram === 'all' || item.programId === filterProgram;
    const matchQuery =
      !query.trim() ||
      `${item.registrationCode} ${item.fullName} ${item.nik} ${item.programTitle}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
    return matchStatus && matchProgram && matchQuery;
  });

  // PPDB Analytics
  const totalCount = items.length;
  const pendingCount = items.filter((i) => i.status === 'pending').length;
  const revisionCount = items.filter((i) => i.status === 'revision').length;
  const acceptedCount = items.filter((i) => i.status === 'accepted').length;
  const rejectedCount = items.filter((i) => i.status === 'rejected').length;
  const withAttachmentCount = items.filter((i) => Boolean(i.attachmentUrl)).length;

  const programBreakdown = programs.map((prog) => {
    const progRegs = items.filter((r) => r.programId === prog.id && r.status !== 'rejected');
    const used = Math.max(prog.enrolledCount, progRegs.length);
    const pct = prog.quota > 0 ? Math.min(100, Math.round((used / prog.quota) * 100)) : 0;
    return {
      id: prog.id,
      title: prog.title,
      used,
      quota: prog.quota,
      pct,
      accepted: items.filter((r) => r.programId === prog.id && r.status === 'accepted').length,
      pending: items.filter((r) => r.programId === prog.id && r.status === 'pending').length,
    };
  });

  const openPrintReport = () => {
    const win = window.open('', '_blank', 'width=1024,height=768');
    if (!win) {
      onToast('Izinkan pop-up browser untuk membuka pratinjau cetak laporan.', 'error');
      return;
    }

    const selectedProgramLabel =
      filterProgram === 'all'
        ? 'Semua Program'
        : programs.find((p) => p.id === filterProgram)?.title || 'Program Terpilih';
    const selectedStatusLabel =
      filterStatus === 'all' ? 'Semua Status' : getPpdbStatusMeta(filterStatus).label;
    const printedAt = formatDateId(new Date().toISOString());

    const rowsHtml =
      filtered.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:24px;color:#666;">Tidak ada data pendaftar pada filter ini.</td></tr>`
        : filtered
            .map((r, idx) => {
              const st = getPpdbStatusMeta(r.status).label;
              return `<tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td style="font-family:monospace;white-space:nowrap;">${escapeHtml(r.registrationCode)}</td>
                <td><strong>${escapeHtml(r.fullName)}</strong><br/><span style="font-size:11px;color:#555;">NIK: ${escapeHtml(r.nik)} (${escapeHtml(r.gender)})</span></td>
                <td>${escapeHtml(r.programTitle)}</td>
                <td style="white-space:nowrap;">${escapeHtml(r.phone)}</td>
                <td>${escapeHtml(st)}</td>
                <td>${escapeHtml(formatShortDateId(r.createdAt))}</td>
              </tr>`;
            })
            .join('');

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Rekap PPDB — ${escapeHtml(settings.schoolName)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 12px; }
    .kop { display: flex; align-items: center; gap: 16px; border-bottom: 3px double #111; padding-bottom: 12px; margin-bottom: 18px; }
    .kop img { width: 58px; height: 58px; object-fit: contain; }
    .kop h1 { margin: 0; font-size: 18px; text-transform: uppercase; letter-spacing: 0.03em; }
    .kop p { margin: 2px 0 0; font-size: 11px; color: #444; }
    .meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; background: #f4f4f5; padding: 10px 14px; border-radius: 6px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #d4d4d8; border-radius: 6px; padding: 8px 12px; }
    .kpi span { display: block; font-size: 10px; text-transform: uppercase; color: #666; }
    .kpi strong { font-size: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #18181b; color: #fff; font-size: 11px; text-transform: uppercase; }
    tr:nth-child(even) td { background: #fafafa; }
    .sign { margin-top: 28px; display: flex; justify-content: flex-end; }
    .sign-box { width: 260px; text-align: center; }
    .sign-space { height: 64px; }
    .actions { margin-bottom: 16px; display: flex; gap: 8px; }
    .btn { padding: 8px 16px; background: #09090b; color: #fff; border: 0; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .actions { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
    <button class="btn" style="background:#52525b" onclick="window.close()">Tutup</button>
  </div>
  <div class="kop">
    <img src="${window.location.origin}/assets/logo-mark.png" alt="Logo SKB" />
    <div>
      <h1>${escapeHtml(settings.schoolName)}</h1>
      <p>Satuan Pendidikan Nonformal Negeri • ${escapeHtml(settings.accreditation || 'Akreditasi A')}${settings.npsn ? ` • NPSN: ${escapeHtml(settings.npsn)}` : ''}</p>
      <p>${escapeHtml(settings.address)} • Telp/WA: ${escapeHtml(settings.phone)}</p>
    </div>
  </div>
  <h2 style="margin:0 0 10px;font-size:15px;">LAPORAN REKAPITULASI PENDAFTAR PPDB TA ${escapeHtml(settings.academicYear)}</h2>
  <div class="meta">
    <div><strong>Filter Program:</strong> ${escapeHtml(selectedProgramLabel)}</div>
    <div><strong>Filter Status:</strong> ${escapeHtml(selectedStatusLabel)}</div>
    <div><strong>Dicetak pada:</strong> ${escapeHtml(printedAt)}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Total Ditampilkan</span><strong>${filtered.length}</strong></div>
    <div class="kpi"><span>Menunggu Verifikasi</span><strong>${filtered.filter((i) => i.status === 'pending').length}</strong></div>
    <div class="kpi"><span>Diterima</span><strong>${filtered.filter((i) => i.status === 'accepted').length}</strong></div>
    <div class="kpi"><span>Revisi / Ditolak</span><strong>${filtered.filter((i) => i.status === 'revision' || i.status === 'rejected').length}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        <th>Kode Daftar</th>
        <th>Nama Lengkap &amp; NIK</th>
        <th>Program Pilihan</th>
        <th>WhatsApp</th>
        <th>Status</th>
        <th>Tanggal</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sign">
    <div class="sign-box">
      <p>Tenggarong Seberang, ${escapeHtml(printedAt)}</p>
      <p><strong>${escapeHtml(settings.headmasterTitle || 'Kepala SKB')}</strong></p>
      <div class="sign-space"></div>
      <p style="text-decoration:underline;font-weight:700;">${escapeHtml(settings.headmasterName)}</p>
    </div>
  </div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      nik: '',
      birthDate: '2002-01-01',
      gender: 'L',
      phone: '',
      email: '',
      address: '',
      lastEducation: 'SMP / Paket B',
      programId: programs[0]?.id || '',
      notes: 'Pendaftaran manual di sekretariat SKB',
      status: 'pending',
      adminNote: '',
    });
    setModalMode('create');
  };

  const openEdit = (item: PpdbRegistration) => {
    setEditing(item);
    setForm({
      fullName: item.fullName,
      nik: item.nik,
      birthDate: item.birthDate,
      gender: item.gender,
      phone: item.phone,
      email: item.email,
      address: item.address,
      lastEducation: item.lastEducation,
      programId: item.programId,
      notes: item.notes,
      status: item.status,
      adminNote: item.adminNote || '',
    });
    setModalMode('edit');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalMode === 'create') {
        const res = await fetch('/api/admin/ppdb', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: form.fullName,
            nik: form.nik,
            birthDate: form.birthDate,
            gender: form.gender,
            phone: form.phone,
            email: form.email,
            address: form.address,
            lastEducation: form.lastEducation,
            programId: form.programId,
            notes: form.notes,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menambah pendaftar');
        onToast(`Pendaftar manual ${data.registration.registrationCode} berhasil ditambahkan.`);
      } else if (editing) {
        const res = await fetch(`/api/admin/ppdb/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan perubahan');
        onToast(`Data & verifikasi ${editing.registrationCode} diperbarui.`);
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan data PPDB.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePromote = async (item: PpdbRegistration) => {
    if (!confirm(`Terima & promosikan ${item.fullName} ke Buku Induk Siswa Aktif?`)) return;
    try {
      const res = await fetch(`/api/admin/ppdb/${item.id}/promote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mempromosikan');
      onToast(`${item.fullName} resmi masuk Siswa Aktif (NIS: ${data.student.nis}).`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mempromosikan.', 'error');
    }
  };

  const handleDelete = async (item: PpdbRegistration) => {
    if (!confirm(`Hapus data pendaftaran ${item.fullName} (${item.registrationCode})?`)) return;
    const res = await fetch(`/api/admin/ppdb/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Data pendaftar dihapus.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Manajemen Pendaftar PPDB</h2>
          <p className="text-sm text-ink-muted">
            Analitik kuota, verifikasi berkas digital, cetak laporan resmi A4, promosi ke Siswa Aktif, dan export CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAnalytics((v) => !v)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-accent transition-colors cursor-pointer"
          >
            <BarChart3 className="h-4 w-4 text-accent" />
            {showAnalytics ? 'Sembunyikan Analitik' : 'Analitik Kuota'}
          </button>
          <button
            type="button"
            onClick={openPrintReport}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-accent transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak Laporan
          </button>
          <a
            href="/api/admin/ppdb/export"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-accent transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Manual
          </button>
        </div>
      </div>

      {/* PPDB Analytics Panel */}
      {showAnalytics && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="skb-card rounded-2xl p-5 lg:col-span-5 space-y-3">
            <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-ink-muted">
              Ringkasan Status Pendaftaran
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-surface-subtle p-3">
                <p className="text-[11px] text-ink-muted">Total Masuk</p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold text-ink tabular-nums">{totalCount}</p>
              </div>
              <div className="rounded-xl border border-line bg-surface-subtle p-3">
                <p className="text-[11px] text-ink-muted">Menunggu / Revisi</p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                  {pendingCount + revisionCount}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-subtle p-3">
                <p className="text-[11px] text-ink-muted">Diterima</p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {acceptedCount}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-subtle p-3">
                <p className="text-[11px] text-ink-muted">Ditolak • Ada Berkas</p>
                <p className="mt-0.5 font-heading text-lg font-extrabold text-ink tabular-nums">
                  {rejectedCount} <span className="text-xs font-normal text-ink-muted">• {withAttachmentCount} berkas</span>
                </p>
              </div>
            </div>
          </div>

          <div className="skb-card rounded-2xl p-5 lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-extrabold uppercase tracking-wider text-ink-muted">
                Keterisian Kuota per Program
              </h3>
              <span className="font-mono text-[11px] text-ink-muted">{programs.length} program</span>
            </div>
            <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
              {programBreakdown.map((p) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-ink">{p.title}</span>
                    <span className="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                      {p.used}/{p.quota} ({p.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className={`h-full rounded-full transition-all ${
                        p.pct >= 95 ? 'bg-rose-500' : p.pct >= 75 ? 'bg-amber-500' : 'bg-accent'
                      }`}
                      style={{ width: `${p.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'revision', 'accepted', 'rejected'] as const).map((st) => {
            const label = st === 'all' ? `Semua (${items.length})` : getPpdbStatusMeta(st).label;
            return (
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
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={filterProgram}
            onChange={(e) => setFilterProgram(e.target.value)}
            aria-label="Filter berdasarkan program"
            className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">Semua Program</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NIK, atau kode..."
              className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="skb-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-subtle text-xs font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3.5">Kode &amp; Tanggal</th>
                <th className="px-4 py-3.5">Calon Warga Belajar</th>
                <th className="px-4 py-3.5">Program &amp; Berkas</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-ink-muted">
                    Tidak ada data pendaftar pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const meta = getPpdbStatusMeta(item.status);
                  const waUrl = buildWhatsappLink(
                    item.phone,
                    `Halo ${item.fullName}, informasi dari Admin ${settings.schoolName} terkait pendaftaran ${item.registrationCode} (${item.programTitle}): Status saat ini *${meta.label}*. ${item.adminNote || ''}`,
                  );
                  return (
                    <tr key={item.id} className="hover:bg-surface-subtle/60 transition-colors">
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <p className="font-heading font-bold text-ink tabular-nums">{item.registrationCode}</p>
                        <p className="text-xs text-ink-muted">{formatShortDateId(item.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-ink">{item.fullName}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          NIK: {item.nik} • WA: {item.phone}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-secondary">{item.address}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-ink">{item.programTitle}</p>
                        <p className="text-xs text-ink-muted">Pendidikan: {item.lastEducation}</p>
                        {item.attachmentUrl && (
                          <a
                            href={item.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 hover:underline dark:bg-emerald-500/20 dark:text-emerald-300"
                          >
                            <FileText className="h-3 w-3" />
                            Lihat Berkas
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        {item.adminNote && (
                          <p className="mt-1 max-w-[200px] truncate text-xs text-ink-muted" title={item.adminNote}>
                            Catatan: {item.adminNote}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-bold text-accent-ink hover:bg-accent-hover cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit / Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePromote(item)}
                            title="Promosikan ke Siswa Aktif"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-accent-soft-ink hover:border-accent cursor-pointer"
                          >
                            <UserCheck className="h-4 w-4" />
                          </button>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Hubungi via WhatsApp"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Hapus pendaftar"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-rose-600 hover:bg-rose-50 dark:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Full Edit + Verification Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="skb-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
              <div>
                {editing && <p className="text-xs font-bold text-accent-soft-ink">{editing.registrationCode}</p>}
                <h3 className="font-heading text-lg font-bold text-ink">
                  {modalMode === 'create' ? 'Tambah Pendaftar PPDB Manual' : `Edit & Verifikasi — ${editing?.fullName}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6 text-sm">
              {modalMode === 'edit' && editing?.attachmentUrl && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate text-xs font-bold text-ink">
                      Lampiran: {editing.attachmentName || 'Berkas Pendaftar'}
                    </span>
                  </div>
                  <a
                    href={editing.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Buka Berkas →
                  </a>
                </div>
              )}

              {modalMode === 'edit' && (
                <div className="rounded-xl border border-accent/35 bg-accent-soft p-4 space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-accent-soft-ink">
                    Keputusan Verifikasi
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-ink">Status Pendaftaran</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value as PpdbStatus })}
                        className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
                      >
                        <option value="pending">Menunggu Verifikasi</option>
                        <option value="revision">Perlu Revisi Berkas</option>
                        <option value="accepted">Diterima</option>
                        <option value="rejected">Belum Lolos</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-ink">Catatan Admin (tampil di Cek Status)</label>
                      <input
                        type="text"
                        value={form.adminNote}
                        onChange={(e) => setForm({ ...form, adminNote: e.target.value })}
                        placeholder="Info orientasi / revisi berkas..."
                        className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-ink-muted">Program Pilihan *</label>
                  <select
                    value={form.programId}
                    onChange={(e) => setForm({ ...form, programId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">NIK (16 Digit) *</label>
                  <input
                    type="text"
                    required
                    pattern="\d{16}"
                    maxLength={16}
                    value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Tanggal Lahir *</label>
                  <input
                    type="date"
                    required
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Jenis Kelamin</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">No. WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-muted">Pendidikan Terakhir</label>
                  <select
                    value={form.lastEducation}
                    onChange={(e) => setForm({ ...form, lastEducation: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  >
                    {EDUCATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-ink-muted">Alamat Domisili *</label>
                  <textarea
                    rows={2}
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2 text-ink"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink-secondary cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : modalMode === 'create' ? 'Simpan Pendaftar' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
