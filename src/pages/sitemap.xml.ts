import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';

export const GET: APIRoute = async ({ site, url }) => {
  const origin = (site?.toString() || url.origin).replace(/\/$/, '');
  const db = getDb();
  const [programs, news] = await Promise.all([db.getPrograms(), db.getNews(false)]);

  const staticPaths = [
    { path: '/', priority: '1.0' },
    { path: '/profil', priority: '0.9' },
    { path: '/program', priority: '0.9' },
    { path: '/ppdb', priority: '0.9' },
    { path: '/cek-status', priority: '0.8' },
    { path: '/berita', priority: '0.8' },
    { path: '/galeri', priority: '0.7' },
    { path: '/informasi', priority: '0.8' },
  ];

  const dynamicPaths = [
    ...programs.map((p) => ({ path: `/program/${p.slug}`, priority: '0.8' })),
    ...news.map((n) => ({ path: `/berita/${n.slug}`, priority: '0.7' })),
  ];

  const urls = [...staticPaths, ...dynamicPaths]
    .map(
      (item) => `  <url>
    <loc>${origin}${item.path}</loc>
    <priority>${item.priority}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
