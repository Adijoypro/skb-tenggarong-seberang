import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Printer,
  MessageCircle,
  Search,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Upload,
  FileText,
  X,
  QrCode,
} from 'lucide-react';
import type { PpdbRegistration, Program } from '@/lib/types';
import { buildWhatsappLink, formatDateId } from '@/lib/utils';
import QrCodeSvg from './QrCodeSvg';

interface Props {
  programs: Program[];
  defaultProgramId?: string;
  ppdbOpen: boolean;
  whatsappDigits: string;
  schoolName: string;
}

const EDUCATION_OPTIONS = [
  'Belum / Tidak Tamat SD',
  'SD / Paket A',
  'SMP / Paket B',
  'SMA / SMK / Paket C',
  'Diploma / Sarjana',
  'Anak Usia Dini (PAUD)',
];

export default function PpdbForm({
  programs,
  defaultProgramId = '',
  ppdbOpen,
  whatsappDigits,
  schoolName,
}: Props) {
  const openPrograms = programs.filter((p) => p.isOpen);
  const firstAvailableProgram =
    openPrograms.find((p) => p.id === defaultProgramId && (p.quota <= 0 || p.enrolledCount < p.quota)) ||
    openPrograms.find((p) => p.quota <= 0 || p.enrolledCount < p.quota) ||
    openPrograms[0];

  const [form, setForm] = useState({
    fullName: '',
    nik: '',
    birthDate: '',
    gender: 'L' as 'L' | 'P',
    phone: '',
    email: '',
    address: '',
    lastEducation: 'SMP / Paket B',
    programId: firstAvailableProgram?.id || '',
    notes: '',
    attachmentUrl: '',
    attachmentName: '',
    website: '',
  });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<PpdbRegistration | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/ppdb/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Gagal mengunggah berkas.');
      } else {
        setForm((prev) => ({
          ...prev,
          attachmentUrl: data.url,
          attachmentName: `${data.fileName} (${data.fileSize})`,
        }));
      }
    } catch {
      setUploadError('Koneksi gagal saat mengunggah berkas.');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/ppdb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Terjadi kesalahan saat mengirim formulir.');
      } else {
        setSubmitted(data.registration);
      }
    } catch {
      setError('Gagal terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!ppdbOpen) {
    return (
      <div className="skb-card rounded-2xl p-8 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <AlertCircle className="h-6 w-6" />
        </span>
        <h3 className="mt-4 font-heading text-2xl font-bold text-ink">Pendaftaran PPDB Sedang Ditutup</h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-ink-secondary">
          Pendaftaran gelombang berjalan sedang ditutup sementara. Hubungi admin SKB via WhatsApp untuk jadwal pembukaan berikutnya.
        </p>
        <a
          href={buildWhatsappLink(whatsappDigits, `Halo Admin ${schoolName}, kapan jadwal pembukaan PPDB berikutnya?`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          Hubungi Admin via WhatsApp
        </a>
      </div>
    );
  }

  if (submitted) {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://skbtenggarongseberang.vercel.app';
    const verifyUrl = `${origin}/cek-status?q=${encodeURIComponent(submitted.registrationCode)}`;
    const waText = `Halo Admin ${schoolName}, saya telah mendaftar PPDB Online.\n\nKode Registrasi: ${submitted.registrationCode}\nNama: ${submitted.fullName}\nProgram: ${submitted.programTitle}\nLink Verifikasi: ${verifyUrl}\n\nMohon info jadwal verifikasi berkas. Terima kasih.`;

    return (
      <div className="skb-card overflow-hidden rounded-2xl border-2 border-accent/50">
        {/* Institutional Digital Pass Masthead */}
        <div className="bg-band px-6 py-6 text-on-band sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img src="/assets/logo-mark.png" alt="Logo SKB" className="h-12 w-12 shrink-0 object-contain" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-highlight">
                  Kartu Bukti Registrasi Digital
                </p>
                <h3 className="font-heading text-xl font-extrabold">{schoolName}</h3>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Tercatat di Sistem
            </span>
          </div>
        </div>

        {/* Perforated Ticket Body + Scannable QR Verification */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-dashed border-accent/60 bg-accent-soft p-5 sm:flex-row">
            <div className="w-full sm:w-auto text-center sm:text-left">
              <p className="text-[11px] font-bold uppercase tracking-wider text-accent-soft-ink">
                Nomor Registrasi Resmi
              </p>
              <p className="mt-1 font-heading text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                {submitted.registrationCode}
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
                <QrCode className="h-3.5 w-3.5 text-accent" />
                Scan QR di samping untuk cek status resmi via HP
              </p>
              <div className="mt-3 no-print">
                <button
                  type="button"
                  onClick={() => copyCode(submitted.registrationCode)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:border-accent transition-colors cursor-pointer"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Kode Tersalin!' : 'Salin Kode'}
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center shrink-0">
              <QrCodeSvg
                value={verifyUrl}
                size={124}
                label={`QR Verifikasi ${submitted.registrationCode}`}
                className="border border-line"
              />
              <span className="mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Scan Verifikasi
              </span>
            </div>
          </div>

          {/* 3-Stage Progress Stepper */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl border border-accent bg-accent-soft p-3">
              <p className="font-extrabold text-accent-soft-ink">1. Terdaftar ✓</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">Data masuk</p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-3">
              <p className="font-bold text-ink">2. Verifikasi</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">Ditinjau admin</p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-3 opacity-70">
              <p className="font-bold text-ink">3. Pengumuman</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">Hasil seleksi</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
              <dt className="text-xs text-ink-muted">Nama Lengkap</dt>
              <dd className="mt-0.5 font-bold text-ink">{submitted.fullName}</dd>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
              <dt className="text-xs text-ink-muted">Program Pilihan</dt>
              <dd className="mt-0.5 font-bold text-ink">{submitted.programTitle}</dd>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
              <dt className="text-xs text-ink-muted">Nomor WhatsApp</dt>
              <dd className="mt-0.5 font-semibold text-ink tabular-nums">{submitted.phone}</dd>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
              <dt className="text-xs text-ink-muted">Tanggal Registrasi</dt>
              <dd className="mt-0.5 font-semibold text-ink">{formatDateId(submitted.createdAt)}</dd>
            </div>
            {submitted.attachmentUrl && (
              <div className="rounded-xl border border-line bg-surface-subtle p-3.5 sm:col-span-2">
                <dt className="text-xs text-ink-muted">Lampiran Berkas Digital</dt>
                <dd className="mt-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <FileText className="h-3.5 w-3.5" />
                    {submitted.attachmentName || 'Berkas Terlampir'}
                  </span>
                  <a
                    href={submitted.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print text-xs font-bold text-accent-soft-ink hover:underline"
                  >
                    Lihat File →
                  </a>
                </dd>
              </div>
            )}
          </dl>

          <p className="text-xs leading-relaxed text-ink-muted">
            Simpan atau cetak kartu ini. Tunjukkan QR Code di atas saat verifikasi berkas fisik (fotokopi KTP/KK, ijazah terakhir, dan pas foto 3×4 sebanyak 3 lembar) di sekretariat SKB.
          </p>

          <div className="no-print flex flex-wrap gap-3 border-t border-line pt-4">
            <a
              href={buildWhatsappLink(whatsappDigits, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-emerald-500 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Konfirmasi via WhatsApp
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-subtle px-5 py-3 text-xs font-bold text-ink hover:border-accent transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
            <a
              href={`/cek-status?q=${encodeURIComponent(submitted.registrationCode)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors"
            >
              <Search className="h-4 w-4" />
              Pantau Status
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="skb-card rounded-2xl p-6 sm:p-8 space-y-6">
      {/* Invisible anti-bot honeypot field */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        className="sr-only"
      />
      <div className="border-b border-line pb-5">
        <p className="skb-eyebrow">Formulir Pendaftaran Resmi</p>
        <h3 className="mt-2 font-heading text-2xl font-extrabold text-ink">Data Calon Warga Belajar</h3>
        <p className="mt-1 text-sm text-ink-muted">
          Pastikan identitas sesuai KTP/KK dan nomor WhatsApp aktif untuk menerima informasi verifikasi.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="ppdb-program" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Pilih Program Belajar <span className="text-rose-500">*</span>
          </label>
          <select
            id="ppdb-program"
            required
            value={form.programId}
            onChange={(e) => setForm({ ...form, programId: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none"
          >
            {openPrograms.map((prog) => {
              const remaining = Math.max(0, prog.quota - prog.enrolledCount);
              const isFull = prog.quota > 0 && remaining === 0;
              return (
                <option key={prog.id} value={prog.id} disabled={isFull}>
                  {prog.title} — {prog.feeLabel} {isFull ? '(Kuota Penuh)' : `(Sisa kuota: ${remaining})`}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="ppdb-name" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Nama Lengkap <span className="text-rose-500">*</span>
          </label>
          <input
            id="ppdb-name"
            type="text"
            required
            minLength={3}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Sesuai KTP / Akta Kelahiran"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ppdb-nik" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            NIK (16 Digit) <span className="text-rose-500">*</span>
          </label>
          <input
            id="ppdb-nik"
            type="text"
            inputMode="numeric"
            pattern="\d{16}"
            maxLength={16}
            required
            value={form.nik}
            onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, '').slice(0, 16) })}
            placeholder="Contoh: 6402061205040001"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink tabular-nums placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ppdb-birth" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Tanggal Lahir <span className="text-rose-500">*</span>
          </label>
          <input
            id="ppdb-birth"
            type="date"
            required
            value={form.birthDate}
            onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ppdb-gender" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Jenis Kelamin <span className="text-rose-500">*</span>
          </label>
          <select
            id="ppdb-gender"
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </div>

        <div>
          <label htmlFor="ppdb-phone" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Nomor WhatsApp Aktif <span className="text-rose-500">*</span>
          </label>
          <input
            id="ppdb-phone"
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0812xxxxxxxx"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink tabular-nums placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="ppdb-email" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Email (Opsional)
          </label>
          <input
            id="ppdb-email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nama@email.com"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ppdb-edu" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Pendidikan Terakhir <span className="text-rose-500">*</span>
          </label>
          <select
            id="ppdb-edu"
            value={form.lastEducation}
            onChange={(e) => setForm({ ...form, lastEducation: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink focus:border-accent focus:outline-none"
          >
            {EDUCATION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ppdb-address" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Alamat Domisili Lengkap <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="ppdb-address"
            rows={3}
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Jalan, RT/RW, Desa/Kelurahan, Kecamatan"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        {/* Optional Document Upload (KK / KTP / Ijazah) */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Upload Berkas Pendukung — Foto KK / KTP / Ijazah (Opsional)
          </label>
          <p className="mt-1 text-xs text-ink-muted">
            Mempercepat verifikasi awal tim admisi. Format JPG, PNG, WebP, atau PDF maksimal 5 MB.
          </p>

          {form.attachmentUrl ? (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">{form.attachmentName}</p>
                  <a
                    href={form.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-accent-soft-ink hover:underline"
                  >
                    Pratinjau berkas terunggah →
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, attachmentUrl: '', attachmentName: '' }))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:text-rose-600 cursor-pointer"
                title="Hapus lampiran"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="mt-2.5 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-subtle/70 px-4 py-5 text-center hover:border-accent transition-colors">
              {uploadingFile ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-accent" />
                  <span className="text-xs font-semibold text-ink">Mengunggah berkas...</span>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-accent" />
                  <span className="text-xs font-bold text-ink">Klik untuk pilih foto / PDF berkas</span>
                  <span className="text-[11px] text-ink-muted">Boleh dilewati dan dibawa saat verifikasi offline</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                disabled={uploadingFile}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          )}
          {uploadError && <p className="mt-1.5 text-xs font-semibold text-rose-600">{uploadError}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ppdb-notes" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Catatan Tambahan / Pilihan Jadwal (Opsional)
          </label>
          <input
            id="ppdb-notes"
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Misal: Mengambil Paket C kelas sore karena bekerja pagi"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">
          Data Anda dilindungi dan hanya digunakan untuk administrasi PPDB SKB.
        </p>
        <button
          type="submit"
          disabled={loading || uploadingFile}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : (
            'Kirim & Terbitkan Kartu QR →'
          )}
        </button>
      </div>
    </form>
  );
}
