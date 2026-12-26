import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { requireAdminApi } from '@/lib/http';
import { escapeCsvCell } from '@/lib/utils';

export const GET: APIRoute = async ({ cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const list = await getDb().getStudents();
  const headers = [
    'NIS',
    'Nomor Sertifikat',
    'Tanggal Lulus',
    'Nama Lengkap',
    'NIK',
    'L/P',
    'WhatsApp',
    'Program',
    'Angkatan',
    'Status',
    'Catatan',
  ];
  const rows = list.map((s) => [
    s.nis,
    s.certificateNumber || '',
    s.graduationDate || '',
    s.fullName,
    s.nik ? `'${s.nik}` : '',
    s.gender,
    s.phone,
    s.programTitle,
    s.cohortYear,
    s.status,
    s.notes,
  ]);
  const csvBody = [headers, ...rows].map((cols) => cols.map(escapeCsvCell).join(',')).join('\r\n');
  const filename = `data-siswa-alumni-skb-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(`\uFEFF${csvBody}`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
};
