import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { resolveSiteOrigin } from '@/lib/utils';

export const GET: APIRoute = async ({ request, site, url }) => {
  const origin = resolveSiteOrigin(request, url, site);
  const db = getDb();
  const [programs, news] = await Promise.all([db.getPrograms(), db.getNews(false)]);
  const today = new Date().toISOString().slice(0, 10);

  const staticPaths: Array<{ path: string; priority: string; changefreq: string; lastmod?: string }> = [
    { path: '/', priority: '1.0', changefreq: 'weekly', lastmod: today },
    { path: '/profil', priority: '0.9', changefreq: 'monthly' },
    { path: '/program', priority: '0.9', changefreq: 'weekly' },
    { path: '/ppdb', priority: '0.9', changefreq: 'weekly' },
    { path: '/cek-status', priority: '0.8', changefreq: 'weekly' },
    { path: '/verifikasi', priority: '0.8', changefreq: 'weekly' },
    { path: '/unduhan', priority: '0.8', changefreq: 'weekly' },
    { path: '/berita', priority: '0.8', changefreq: 'daily' },
    { path: '/galeri', priority: '0.7', changefreq: 'monthly' },
    { path: '/informasi', priority: '0.8', changefreq: 'monthly' },
  ];

  const dynamicPaths = [
    ...programs.map((p) => ({
      path: `/program/${p.slug}`,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: (p.createdAt || '').slice(0, 10) || undefined,
    })),
    ...news.map((n) => ({
      path: `/berita/${n.slug}`,
      priority: '0.7',
      changefreq: 'monthly',
      lastmod: (n.updatedAt || n.publishedAt || '').slice(0, 10) || undefined,
    })),
  ];

  const urls = [...staticPaths, ...dynamicPaths]
    .map(
      (item) => `  <url>
    <loc>${origin}${item.path}</loc>${item.lastmod ? `\n    <lastmod>${item.lastmod}</lastmod>` : ''}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
};
