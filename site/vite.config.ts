import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import about from './package.json' with { type: 'json' };

export default defineConfig({
  // Relative addresses, so that the pages work under any path.
  plugins: [sveltekit({ adapter: adapter(), paths: { relative: true }, version: { name: about.version } })],
});
