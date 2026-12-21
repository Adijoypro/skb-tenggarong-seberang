import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/db/supabase';
import { errorResponse, jsonResponse } from '@/lib/http';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};
const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const BUCKET_NAME = 'skb-media';

// Simple per-IP in-memory rate limit (max 15 uploads per 10 minutes)
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    const settings = await getDb().getSettings();
    if (!settings.ppdbOpen) {
      return errorResponse('Pendaftaran PPDB sedang ditutup.', 403);
    }

    const origin = request.headers.get('origin');
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return errorResponse('Permintaan lintas origin ditolak.', 403);
        }
      } catch {
        return errorResponse('Header Origin tidak valid.', 403);
      }
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      clientAddress ||
      'unknown';
    if (!checkRateLimit(ip)) {
      return errorResponse('Terlalu banyak unggahan berkas. Silakan tunggu beberapa menit.', 429);
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return errorResponse('File berkas wajib dipilih.', 400);
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return errorResponse('Format berkas harus JPG, PNG, WebP, atau PDF.', 400);
    }
    if (file.size > MAX_BYTES) {
      return errorResponse('Ukuran berkas maksimal 5 MB.', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `ppdb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const originalName = (file.name || safeName).replace(/[^\w.\-\s()]/g, '').slice(0, 120) || safeName;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const objectPath = `ppdb-docs/${safeName}`;
      let { error } = await sb.storage
        .from(BUCKET_NAME)
        .upload(objectPath, buffer, { contentType: file.type, upsert: false });

      if (error && /bucket|not found/i.test(error.message)) {
        await sb.storage.createBucket(BUCKET_NAME, { public: true });
        const retry = await sb.storage
          .from(BUCKET_NAME)
          .upload(objectPath, buffer, { contentType: file.type, upsert: false });
        error = retry.error;
      }

      if (error) {
        return errorResponse(`Gagal mengunggah berkas ke penyimpanan: ${error.message}`, 500);
      }

      const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(objectPath);
      return jsonResponse(
        {
          ok: true,
          url: data.publicUrl,
          fileName: originalName,
          fileSize: formatBytes(file.size),
        },
        201,
      );
    }

    if (process.env.VERCEL) {
      return errorResponse(
        'Upload berkas di server produksi memerlukan koneksi Supabase Storage.',
        500,
      );
    }

    const uploadDir = path.resolve(process.cwd(), 'data', 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, safeName), buffer);
    return jsonResponse(
      {
        ok: true,
        url: `/api/uploads/${safeName}`,
        fileName: originalName,
        fileSize: formatBytes(file.size),
      },
      201,
    );
  } catch {
    return errorResponse('Gagal mengunggah berkas pendaftaran.', 500);
  }
};
