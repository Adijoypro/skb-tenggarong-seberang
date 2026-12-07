import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';

export const GET: APIRoute = async ({ url }) => {
  const q = url.searchParams.get('q')?.trim() || '';
  if (q.length < 6) {
    return errorResponse('Masukkan Nomor Registrasi (mis. PPDB-2026-0001) atau 16 digit NIK.', 400);
  }

  const db = getDb();
  const matches = await db.findPpdbByCodeOrNik(q);

  // Kembalikan data publik yang aman (tanpa mengekspos alamat/email lengkap)
  const sanitized = matches.map((item) => ({
    registrationCode: item.registrationCode,
    fullName: item.fullName,
    nikMasked: `${item.nik.slice(0, 4)}••••••••${item.nik.slice(-4)}`,
    programTitle: item.programTitle,
    status: item.status,
    adminNote: item.adminNote,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }));

  return jsonResponse({ results: sanitized });
};
