import { mark } from '#lib/code.ts';
import { samples } from '#lib/samples.ts';

export const load = async () => ({ code: await Promise.all(samples.map((s) => mark(s.code, s.lang))) });
