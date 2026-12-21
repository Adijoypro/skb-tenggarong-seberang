import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { requireAdminApi } from '@/lib/http';
import { escapeCsvCell } from '@/lib/utils';

export const GET: APIRoute = async ({ cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const list = await getDb().getPpdbList();
  const headers = [
    'Kode Registrasi',
    'Nama Lengkap',
    'NIK',
    'Tanggal Lahir',
    'L/P',
    'WhatsApp',
    'Email',
    'Alamat',
    'Pendidikan Terakhir',
    'Program Pilihan',
    'Status',
    'Catatan Admin',
    'Lampiran Berkas',
    'Waktu Daftar',
  ];

  const rows = list.map((r) => [
    r.registrationCode,
    r.fullName,
    `'${r.nik}`, // menjaga 16 digit NIK tidak terpotong di Excel
    r.birthDate,
    r.gender,
    r.phone,
    r.email,
    r.address,
    r.lastEducation,
    r.programTitle,
    r.status,
    r.adminNote,
    r.attachmentUrl || '',
    r.createdAt,
  ]);

  const csvBody = [headers, ...rows]
    .map((cols) => cols.map(escapeCsvCell).join(','))
    .join('\r\n');

  const filename = `rekap-ppdb-skb-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(`\uFEFF${csvBody}`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
};
