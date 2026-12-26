import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';

export const GET: APIRoute = async ({ url }) => {
  const q = url.searchParams.get('q')?.trim() || '';
  if (q.length < 3) {
    return errorResponse('Masukkan Nomor Sertifikat (mis. SKB-TGRS/2026/001) atau NIS Warga Belajar.', 400);
  }

  const db = getDb();
  const [matches, settings] = await Promise.all([
    db.findStudentByCertificateOrNis(q),
    db.getSettings(),
  ]);

  // Hanya kembalikan data verifikasi publik yang aman (tanpa NIK/HP/catatan internal)
  const results = matches.map((s) => ({
    nis: s.nis,
    certificateNumber: s.certificateNumber || '',
    fullName: s.fullName,
    programTitle: s.programTitle,
    cohortYear: s.cohortYear,
    graduationDate: s.graduationDate || '',
    status: s.status,
    schoolName: settings.schoolName,
    accreditation: settings.accreditation || 'Akreditasi A',
    npsn: settings.npsn || '',
  }));

  return jsonResponse({ results });
};
