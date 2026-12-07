import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Printer,
  MessageCircle,
  Search,
  AlertCircle,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import type { PpdbRegistration, Program } from '@/lib/types';
import { buildWhatsappLink, formatDateId } from '@/lib/utils';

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
  const [form, setForm] = useState({
    fullName: '',
    nik: '',
    birthDate: '',
    gender: 'L' as 'L' | 'P',
    phone: '',
    email: '',
    address: '',
    lastEducation: 'SMP / Paket B',
    programId: defaultProgramId || openPrograms[0]?.id || '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<PpdbRegistration | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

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
    const waText = `Halo Admin ${schoolName}, saya telah mendaftar PPDB Online.\n\nKode Registrasi: ${submitted.registrationCode}\nNama: ${submitted.fullName}\nProgram: ${submitted.programTitle}\n\nMohon info jadwal verifikasi berkas. Terima kasih.`;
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

        {/* Perforated Ticket Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-accent/60 bg-accent-soft p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-accent-soft-ink">
                Nomor Registrasi Resmi
              </p>
              <p className="mt-1 font-heading text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                {submitted.registrationCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyCode(submitted.registrationCode)}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:border-accent transition-colors cursor-pointer"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? 'Kode Tersalin!' : 'Salin Kode'}
            </button>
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
          </dl>

          <p className="text-xs leading-relaxed text-ink-muted">
            Simpan atau cetak kartu ini. Siapkan fotokopi KTP/KK, ijazah terakhir, dan pas foto 3×4 (3 lembar) untuk proses verifikasi di sekretariat SKB.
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
            {openPrograms.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.title} — {prog.feeLabel} (Sisa kuota: {Math.max(0, prog.quota - prog.enrolledCount)})
              </option>
            ))}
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
          disabled={loading}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses...
            </>
          ) : (
            'Kirim & Terbitkan Kartu Daftar →'
          )}
        </button>
      </div>
    </form>
  );
}
