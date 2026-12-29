import { error } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { pages, render } from '#lib/docs.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((p) => ({ page: p.slug }));
export const load: PageServerLoad = async ({ params }) => {
  // The parameter keeps the slash at the end of the address.
  const at = pages.findIndex((p) => `${p.slug}/` === params.page);
  if (at < 0) error(404, 'There is no such page.');
  return { at, ...(await render(pages[at]!, (slug) => resolve(`docs/${slug}/`))) };
};
