import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute } from 'astro';

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export const GET: APIRoute = async ({ params }) => {
  const raw = params.file || '';
  if (!/^[a-zA-Z0-9._-]+$/.test(raw)) {
    return new Response('Not found', { status: 404 });
  }
  const ext = path.extname(raw).toLowerCase();
  const mime = MIME_MAP[ext];
  if (!mime) return new Response('Not found', { status: 404 });

  const filePath = path.resolve(process.cwd(), 'data', 'uploads', raw);
  try {
    const buf = await fs.readFile(filePath);
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
};
