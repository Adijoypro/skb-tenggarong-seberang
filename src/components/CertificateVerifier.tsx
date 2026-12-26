import { useEffect, useState, type FormEvent } from 'react';
import {
  Search,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Award,
  Printer,
  BadgeCheck,
} from 'lucide-react';
import type { StudentStatus } from '@/lib/types';
import { formatDateId } from '@/lib/utils';
import QrCodeSvg from './QrCodeSvg';

interface VerificationRecord {
  nis: string;
  certificateNumber: string;
  fullName: string;
  programTitle: string;
  cohortYear: string;
  graduationDate: string;
  status: StudentStatus;
  schoolName: string;
  accreditation: string;
  npsn: string;
}

interface Props {
  initialQuery?: string;
}

const STATUS_BADGE: Record<StudentStatus, { label: string; cls: string }> = {
  lulus: {
    label: 'LULUS / BERSERTIFIKAT RESMI',
    cls: 'bg-emerald-600 text-white',
  },
  aktif: {
    label: 'WARGA BELAJAR AKTIF TERDAFTAR',
    cls: 'bg-sky-600 text-white',
  },
  cuti: {
    label: 'STATUS CUTI BELAJAR',
    cls: 'bg-amber-600 text-white',
  },
  nonaktif: {
    label: 'NONAKTIF',
    cls: 'bg-zinc-600 text-white',
  },
};

export default function CertificateVerifier({ initialQuery = '' }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<VerificationRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runLookup = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 3) {
      setError('Masukkan minimal 3 karakter (Nomor Sertifikat / SKL atau NIS Warga Belajar).');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/verifikasi?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memeriksa keaslian data.');
        setResults(null);
      } else {
        setResults(data.results || []);
      }
    } catch {
      setError('Koneksi gagal. Silakan periksa internet Anda dan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 3) {
      runLookup(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runLookup(query);
  };

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://skbtenggarongseberang.vercel.app';

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="no-print skb-card rounded-2xl p-6 sm:p-8">
        <label
          htmlFor="verify-query"
          className="block text-xs font-bold uppercase tracking-wider text-ink-muted"
        >
          Nomor Sertifikat / SKL atau Nomor Induk Siswa (NIS)
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="verify-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: SKB-TGRS/2026/001 atau 2026-001"
              className="w-full rounded-xl border border-line bg-surface-subtle py-3.5 pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Verifikasi Keaslian
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Instansi, perusahaan, atau pemberi kerja dapat memindai <strong>QR Code</strong> pada Kartu Warga Belajar maupun Sertifikat Pelatihan SKB untuk memvalidasi keaslian dokumen secara langsung.
        </p>
      </form>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {results !== null && results.length === 0 && (
        <div className="skb-card rounded-2xl border-rose-300/60 p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <AlertCircle className="h-6 w-6" />
          </span>
          <p className="mt-3 font-heading text-lg font-extrabold text-ink">Data Tidak Ditemukan di Sistem</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
            Nomor Sertifikat atau NIS yang dimasukkan tidak terdaftar pada pangkalan data resmi SKB Tenggarong Seberang. Periksa kembali penulisan kode atau hubungi sekretariat SKB.
          </p>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-5">
          {results.map((item) => {
            const badge = STATUS_BADGE[item.status] || STATUS_BADGE.aktif;
            const codeForQr = item.certificateNumber || item.nis;
            const verifyUrl = `${origin}/verifikasi?q=${encodeURIComponent(codeForQr)}`;
            return (
              <div
                key={`${item.nis}-${item.certificateNumber}`}
                className="skb-card overflow-hidden rounded-2xl border-2 border-emerald-500/50 shadow-lg"
              >
                {/* Official Emerald Verification Masthead */}
                <div className="bg-band px-6 py-5 text-on-band sm:px-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src="/assets/logo-mark.png"
                        alt={`Logo ${item.schoolName}`}
                        className="h-12 w-12 shrink-0 object-contain"
                      />
                      <div>
                        <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          DOKUMEN &amp; DATA TERVERIFIKASI ASLI
                        </p>
                        <h3 className="font-heading text-xl font-extrabold">{item.schoolName}</h3>
                        <p className="font-mono text-[10.5px] text-on-band-muted">
                          {item.accreditation}
                          {item.npsn ? ` • NPSN ${item.npsn}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-3.5 py-1.5 font-mono text-[10.5px] font-bold tracking-wider ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="no-print inline-flex items-center gap-1.5 rounded-lg border border-line-band bg-band-elevated px-3 py-1.5 text-xs font-bold text-on-band hover:border-highlight cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Cetak
                      </button>
                    </div>
                  </div>
                </div>

                {/* Verified Details + QR Seal */}
                <div className="p-6 sm:p-8">
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                        <Award className="h-5 w-5 shrink-0" />
                        <p className="text-sm font-bold">
                          Tercatat resmi pada buku induk &amp; arsip digital {item.schoolName}.
                        </p>
                      </div>

                      <dl className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Nama Lengkap</dt>
                          <dd className="mt-0.5 font-heading text-base font-extrabold text-ink">{item.fullName}</dd>
                        </div>
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Nomor Induk Siswa (NIS)</dt>
                          <dd className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">{item.nis}</dd>
                        </div>
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Program Pendidikan / Pelatihan</dt>
                          <dd className="mt-0.5 font-bold text-ink">{item.programTitle}</dd>
                        </div>
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Tahun Angkatan</dt>
                          <dd className="mt-0.5 font-semibold text-ink tabular-nums">{item.cohortYear}</dd>
                        </div>
                        {item.certificateNumber && (
                          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
                            <dt className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                              Nomor Sertifikat / SKL Resmi
                            </dt>
                            <dd className="mt-0.5 font-mono text-sm font-extrabold text-ink tabular-nums">
                              {item.certificateNumber}
                            </dd>
                          </div>
                        )}
                        {item.graduationDate && (
                          <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                            <dt className="text-xs text-ink-muted">Tanggal Kelulusan / Terbit</dt>
                            <dd className="mt-0.5 font-semibold text-ink">{formatDateId(item.graduationDate)}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="flex flex-col items-center self-center sm:self-start shrink-0 rounded-2xl border border-line bg-surface-subtle p-3.5">
                      <QrCodeSvg
                        value={verifyUrl}
                        size={112}
                        label={`QR Verifikasi ${codeForQr}`}
                        className="border border-line"
                      />
                      <span className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        Verified QR
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
