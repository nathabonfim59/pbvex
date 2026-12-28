import { ADDRESS } from '#lib/address.ts';

export const prerender = true;
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', ADDRESS)}\n`, { headers: { 'content-type': 'text/plain' } });
