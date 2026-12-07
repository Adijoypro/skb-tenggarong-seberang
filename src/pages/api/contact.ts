import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';
import { contactCreateSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const parsed = contactCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Mohon lengkapi formulir pesan dengan benar.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const db = getDb();
    const created = await db.createMessage(parsed.data);
    return jsonResponse({ ok: true, id: created.id }, 201);
  } catch {
    return errorResponse('Gagal mengirim pesan. Silakan coba beberapa saat lagi.', 400);
  }
};
