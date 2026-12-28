import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import about from './package.json' with { type: 'json' };

export default defineConfig({
  // The server gives this out at /_/. Addresses live after the #, so it needs one page and no fallback.
  plugins: [sveltekit({
    adapter: adapter(),
    paths: { base: '/_', relative: false },
    router: { type: 'hash' },
    // The same source gives the same files.
    version: { name: about.version },
    output: { bundleStrategy: 'single' },
    csp: {
      mode: 'hash',
      directives: {
        'default-src': ['none'],
        'script-src': ['self'],
        'style-src': ['self', 'unsafe-inline'],
        'img-src': ['self', 'data:', 'blob:'],
        'connect-src': ['self'],
        'form-action': ['none'],
        'base-uri': ['none'],
      },
    },
  })],
  server: { proxy: { '/api': process.env.PBVEX_URL ?? 'http://127.0.0.1:8090' } },
});
