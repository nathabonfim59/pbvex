import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import about from './package.json' with { type: 'json' };

// 404.html is shown at any path, so it names the site's whole path, and the pages aren't there yet while they are
// built. test/pages.mjs checks that what it names exists.
const handleHttpError = ({ referrer, message }: { referrer: string | null; message: string }) => {
  if (referrer !== '/404') throw new Error(message);
};

export default defineConfig({
  // Relative addresses, so that the pages work under any path.
  plugins: [sveltekit({ adapter: adapter(), paths: { relative: true }, prerender: { handleHttpError }, version: { name: about.version } })],
});
