import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { testimonialUpsertSchema } from '@/lib/validators';

export const GET: APIRoute = async ({ cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;
  const testimonials = await getDb().getTestimonials(true);
  return jsonResponse({ testimonials });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  try {
    const body = await request.json();
    const parsed = testimonialUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Data testimoni tidak valid.', 400);
    }
    const created = await getDb().createTestimonial(parsed.data);
    return jsonResponse({ ok: true, testimonial: created }, 201);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal menyimpan testimoni.', 400);
  }
};
