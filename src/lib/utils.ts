import type { PpdbStatus, ProgramCategory } from './types';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatDateId(dateInput: string): string {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatShortDateId(dateInput: string): string {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function buildWhatsappLink(whatsappDigits: string, text?: string): string {
  const cleaned = whatsappDigits.replace(/[^\d]/g, '');
  const normalized = cleaned.startsWith('0') ? `62${cleaned.slice(1)}` : cleaned;
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function getProgramCategoryLabel(category: ProgramCategory): string {
  const labels: Record<ProgramCategory, string> = {
    kesetaraan: 'Pendidikan Kesetaraan',
    vokasi: 'Kursus & Vokasi',
    paud: 'PAUD Terpadu',
    literasi: 'Taman Bacaan (TBM)',
  };
  return labels[category] || category;
}

export function getPpdbStatusMeta(status: PpdbStatus): {
  label: string;
  badgeClass: string;
  description: string;
} {
  switch (status) {
    case 'accepted':
      return {
        label: 'Diterima',
        badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
        description: 'Selamat! Pendaftaran Anda telah diverifikasi dan dinyatakan diterima.',
      };
    case 'revision':
      return {
        label: 'Perlu Revisi Berkas',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        description: 'Mohon periksa catatan admin dan lengkapi berkas yang diminta.',
      };
    case 'rejected':
      return {
        label: 'Belum Lolos',
        badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
        description: 'Pendaftaran belum dapat diproses pada gelombang ini. Hubungi admin untuk info lanjutan.',
      };
    default:
      return {
        label: 'Menunggu Verifikasi',
        badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
        description: 'Berkas pendaftaran Anda sudah masuk dan sedang ditinjau oleh tim admisi SKB.',
      };
  }
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function resolveSiteOrigin(request: Request, astroUrl: URL, astroSite?: URL): string {
  const configured = (process.env.PUBLIC_SITE_URL || '').trim();
  if (configured) return configured.replace(/\/$/, '');

  const fwdProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const fwdHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '')
    .split(',')[0]
    ?.trim();
  if (fwdHost && !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(fwdHost)) {
    return `${fwdProto || 'https'}://${fwdHost}`.replace(/\/$/, '');
  }
  if (astroSite?.origin && !/localhost|127\.0\.0\.1/i.test(astroSite.origin)) {
    return astroSite.origin.replace(/\/$/, '');
  }
  return (astroUrl.origin || 'https://skbtenggarongseberang.vercel.app').replace(/\/$/, '');
}
