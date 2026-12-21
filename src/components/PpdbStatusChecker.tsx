import { useEffect, useState, type FormEvent } from 'react';
import { Search, Loader2, AlertCircle, FileCheck2, Printer } from 'lucide-react';
import type { PpdbStatus } from '@/lib/types';
import { formatDateId, getPpdbStatusMeta } from '@/lib/utils';
import QrCodeSvg from './QrCodeSvg';

interface StatusResult {
  registrationCode: string;
  fullName: string;
  nikMasked: string;
  programTitle: string;
  status: PpdbStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  initialQuery?: string;
}

export default function PpdbStatusChecker({ initialQuery = '' }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<StatusResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 6) {
      setError('Masukkan minimal 6 karakter (Kode Registrasi PPDB atau 16 digit NIK).');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/ppdb/status?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memeriksa status.');
        setResults(null);
      } else {
        setResults(data.results || []);
      }
    } catch {
      setError('Koneksi gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 6) {
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://skbtenggarongseberang.vercel.app';

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="no-print skb-card rounded-2xl p-6 sm:p-8">
        <label htmlFor="status-query" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
          Nomor Registrasi atau NIK (16 Digit)
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="status-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: PPDB-2026-0001 atau 16 digit NIK sesuai KTP/KK"
              className="w-full rounded-xl border border-line bg-surface-subtle py-3.5 pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Periksa Status
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Tip: Anda juga dapat langsung memindai <strong>QR Code</strong> pada Kartu Registrasi Digital menggunakan kamera HP untuk membuka status secara otomatis.
        </p>
      </form>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {results !== null && results.length === 0 && (
        <div className="skb-card rounded-2xl p-8 text-center">
          <p className="font-heading text-lg font-bold text-ink">Data Pendaftaran Tidak Ditemukan</p>
          <p className="mt-1 text-sm text-ink-muted">
            Pastikan Nomor Registrasi atau 16 digit NIK sesuai bukti pendaftaran Anda.
          </p>
          <a
            href="/ppdb"
            className="mt-4 inline-flex rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors"
          >
            Ke Formulir PPDB →
          </a>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-4">
          {results.map((item) => {
            const meta = getPpdbStatusMeta(item.status);
            const stage = item.status === 'accepted' || item.status === 'rejected' ? 3 : 2;
            const verifyUrl = `${origin}/cek-status?q=${encodeURIComponent(item.registrationCode)}`;
            return (
              <div key={item.registrationCode} className="skb-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-subtle px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <FileCheck2 className="h-5 w-5 text-accent" />
                    <span className="font-heading text-lg font-extrabold text-ink tabular-nums">
                      {item.registrationCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3.5 py-1 text-xs font-bold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="no-print inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-bold text-ink hover:border-accent cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Cetak
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Visual Pipeline Tracker */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl border border-accent bg-accent-soft p-2.5 font-bold text-accent-soft-ink">
                      1. Terdaftar ✓
                    </div>
                    <div
                      className={`rounded-xl border p-2.5 font-bold ${
                        stage >= 2
                          ? 'border-accent bg-accent-soft text-accent-soft-ink'
                          : 'border-line bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      2. Verifikasi {stage === 3 ? '✓' : '…'}
                    </div>
                    <div
                      className={`rounded-xl border p-2.5 font-bold ${
                        stage === 3
                          ? 'border-accent bg-accent-soft text-accent-soft-ink'
                          : 'border-line bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      3. Keputusan {stage === 3 ? '✓' : ''}
                    </div>
                  </div>

                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1 space-y-4">
                      <p className="text-sm text-ink-secondary">{meta.description}</p>
                      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Nama Pendaftar</dt>
                          <dd className="mt-0.5 font-bold text-ink">{item.fullName}</dd>
                        </div>
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">NIK</dt>
                          <dd className="mt-0.5 font-semibold text-ink tabular-nums">{item.nikMasked}</dd>
                        </div>
                        <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                          <dt className="text-xs text-ink-muted">Program Pilihan</dt>
                          <dd className="mt-0.5 font-bold text-ink">{item.programTitle}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="flex flex-col items-center self-center sm:self-start shrink-0">
                      <QrCodeSvg
                        value={verifyUrl}
                        size={104}
                        label={`QR Status ${item.registrationCode}`}
                        className="border border-line"
                      />
                      <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        QR Verifikasi
                      </span>
                    </div>
                  </div>

                  {item.adminNote && (
                    <div className="rounded-xl border border-accent/35 bg-accent-soft p-4 text-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-accent-soft-ink">
                        Catatan Tim Admisi SKB
                      </p>
                      <p className="mt-1 text-ink">{item.adminNote}</p>
                    </div>
                  )}

                  <p className="text-xs text-ink-muted">
                    Terdaftar: {formatDateId(item.createdAt)} • Diperbarui: {formatDateId(item.updatedAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
