import { httpAction, query } from 'pbvex/server';
import { v } from 'pbvex/values';

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const any = v.optional(v.any());

/** Does with `crypto.subtle` whatever it is told, and says what came out or the name of the error. */
export const subtle = query({ args: { do: any, algorithm: any, format: any, key: any, keyAlgorithm: any, usages: any, signature: any, data: any }, handler: async (_: any, a: any) => {
  const s: any = (globalThis as any).crypto.subtle;
  try {
    if (a.do === 'digest') return hex(await s.digest(a.algorithm, a.data));
    const key = await s.importKey(a.format, a.key, a.keyAlgorithm, false, a.usages);
    return a.do === 'sign' ? hex(await s.sign(a.algorithm, key, a.data)) : await s.verify(a.algorithm, key, a.signature, a.data);
  } catch (e: any) { return `threw ${e.name}`; }
} });
export const endless = query({ args: {}, handler: async () => {
  const data = new Uint8Array(4194304);
  for (;;) await (globalThis as any).crypto.subtle.digest('SHA-512', data);
} });

/** Tells what arrived, and whether it is signed. */
export const signed = httpAction({ route: { method: 'POST', path: 'signed' }, handler: async (_: any, r: any) => {
  const s: any = (globalThis as any).crypto.subtle, body = await r.arrayBuffer(), signature = r.headers.get('x-signature') ?? '';
  const key = await s.importKey('raw', new TextEncoder().encode('only-for-tests'), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const valid = await s.verify('HMAC', key, Uint8Array.from(signature.match(/[0-9a-f]{2}/g) ?? [], (x: any) => parseInt(x, 16)), body);
  return new Response(JSON.stringify({ valid, sum: hex(await s.digest('SHA-256', body)), odd: r.headers.get('x-odd') }));
} });
