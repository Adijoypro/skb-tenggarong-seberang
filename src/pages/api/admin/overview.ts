import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { jsonResponse, requireAdminApi } from '@/lib/http';

export const GET: APIRoute = async ({ cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const db = getDb();
  const [data, stats] = await Promise.all([db.getAll(), db.getDashboardStats()]);
  return jsonResponse({ stats, ...data });
};
