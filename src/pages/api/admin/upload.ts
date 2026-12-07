import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/db/supabase';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const MAX_BYTES = 2 * 1024 * 1024; // 2MB
const BUCKET_NAME = 'skb-media';

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return errorResponse('File gambar wajib dipilih.', 400);
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return errorResponse('Format gambar harus JPG, PNG, WebP, atau GIF.', 400);
    }
    if (file.size > MAX_BYTES) {
      return errorResponse('Ukuran file maksimal 2MB.', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `skb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${ext}`;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      let { error } = await sb.storage
        .from(BUCKET_NAME)
        .upload(safeName, buffer, { contentType: file.type, upsert: false });

      if (error && /bucket|not found/i.test(error.message)) {
        await sb.storage.createBucket(BUCKET_NAME, { public: true });
        const retry = await sb.storage
          .from(BUCKET_NAME)
          .upload(safeName, buffer, { contentType: file.type, upsert: false });
        error = retry.error;
      }

      if (error) {
        return errorResponse(`Upload ke Supabase Storage gagal: ${error.message}`, 500);
      }

      const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(safeName);
      return jsonResponse({ ok: true, url: data.publicUrl }, 201);
    }

    if (process.env.VERCEL) {
      return errorResponse(
        'Upload gambar di Vercel memerlukan koneksi Supabase Storage. Mohon lengkapi variabel Supabase di Environment Variables Vercel.',
        500,
      );
    }

    const uploadDir = path.resolve(process.cwd(), 'data', 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, safeName), buffer);
    return jsonResponse({ ok: true, url: `/api/uploads/${safeName}` }, 201);
  } catch {
    return errorResponse('Gagal mengunggah gambar.', 500);
  }
};
