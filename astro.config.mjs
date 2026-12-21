import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

const isVercel = Boolean(process.env.VERCEL);
const siteUrl =
  process.env.PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://skbtenggarongseberang.vercel.app');

export default defineConfig({
  site: siteUrl,
  output: 'server',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'tap',
  },
  security: {
    // Validasi same-origin ditangani secara host-aware di src/lib/http.ts agar multipart upload
    // tetap aman namun tidak gagal di localhost maupun domain preview Vercel.
    checkOrigin: false,
  },
  adapter: isVercel ? vercel() : node({ mode: 'standalone' }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
