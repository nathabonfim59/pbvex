import type { Handle } from '@sveltejs/kit/hooks';
import { ADDRESS } from '#lib/address.ts';

/** The page for unknown addresses is shown at any depth, so what it refers to can't be relative like everywhere else. */
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, event.route.id === '/404' ? { transformPageChunk: ({ html }) => html.replace(/(href|src)="\.\//g, `$1="${new URL(ADDRESS).pathname}`) } : {});
