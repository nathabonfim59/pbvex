import { ADDRESS } from '#lib/address.ts';
import { pages } from '#lib/docs.ts';

export const prerender = true;
export const GET = () => {
  const all = ['', 'docs/', ...pages.map((p) => `docs/${p.slug}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map((path) => `  <url><loc>${new URL(path, ADDRESS)}</loc></url>`).join('\n')}
</urlset>
`, { headers: { 'content-type': 'application/xml' } });
};
