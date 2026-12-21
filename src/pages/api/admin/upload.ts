import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/db/supabase';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_DOC_TYPES: Record<string, string> = {
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB
const MAX_DOC_BYTES = 8 * 1024 * 1024; // 8MB
const BUCKET_NAME = 'skb-media';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  try {
    const formData = await request.formData();
    const kind = String(formData.get('kind') || 'image');
    const isDoc = kind === 'document';
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return errorResponse(isDoc ? 'File dokumen wajib dipilih.' : 'File gambar wajib dipilih.', 400);
    }

    const allowed = isDoc ? ALLOWED_DOC_TYPES : ALLOWED_IMAGE_TYPES;
    const ext = allowed[file.type];
    if (!ext) {
      return errorResponse(
        isDoc
          ? 'Format dokumen harus PDF, Word (DOC/DOCX), Excel (XLS/XLSX), atau gambar (JPG/PNG/WebP).'
          : 'Format gambar harus JPG, PNG, WebP, atau GIF.',
        400,
      );
    }
    const maxBytes = isDoc ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return errorResponse(`Ukuran file maksimal ${isDoc ? '8MB' : '2MB'}.`, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const prefix = isDoc ? 'doc' : 'skb';
    const safeName = `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const storagePath = isDoc ? `docs/${safeName}` : safeName;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      let { error } = await sb.storage
        .from(BUCKET_NAME)
        .upload(storagePath, buffer, { contentType: file.type, upsert: false });

      if (error && /bucket|not found/i.test(error.message)) {
        await sb.storage.createBucket(BUCKET_NAME, { public: true });
        const retry = await sb.storage
          .from(BUCKET_NAME)
          .upload(storagePath, buffer, { contentType: file.type, upsert: false });
        error = retry.error;
      }

      if (error) {
        return errorResponse(`Upload ke Supabase Storage gagal: ${error.message}`, 500);
      }

      const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
      return jsonResponse(
        {
          ok: true,
          url: data.publicUrl,
          fileName: file.name,
          fileSize: formatBytes(file.size),
        },
        201,
      );
    }

    if (process.env.VERCEL) {
      return errorResponse(
        'Upload file di Vercel memerlukan koneksi Supabase Storage. Mohon lengkapi variabel Supabase di Environment Variables Vercel.',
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
        fileName: file.name,
        fileSize: formatBytes(file.size),
      },
      201,
    );
  } catch {
    return errorResponse('Gagal mengunggah file.', 500);
  }
};
