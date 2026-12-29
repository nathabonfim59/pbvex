import { json } from '@sveltejs/kit';
import { searchIndex } from '#lib/docs.ts';

export const prerender = true;
export const GET = async () => json(await searchIndex());
