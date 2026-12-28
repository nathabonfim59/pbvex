import { ApplicationError, Response, action, httpAction, internalAction, internalQuery, mutation, query } from 'pbvex/server';
import { v } from 'pbvex/values';
import { api, internal } from './_generated/api';

type Tree = { name: string; children: Tree[] };
const tree: any = v.recursive<Tree>('Tree', () => v.object({ name: v.string(), children: v.array(tree) }));

export const echo = query({ args: { value: v.any() }, handler: async (_: any, a: any) => a.value });
export const strict = query({ args: v.object({ a: v.number(), b: v.defaulted(v.string(), 'dflt'), c: v.optional(v.union(v.literal('x'), v.int64(), v.bytes())), t: v.optional(tree) }), returns: v.object({ a: v.number(), b: v.string(), c: v.optional(v.any()), t: v.optional(tree) }), handler: async (_: any, a: any) => a });
export const lying = query({ args: {}, returns: v.number(), handler: async () => 'text' as any });
export const known = query({ args: { ids: v.array(v.string()) }, handler: async (ctx: any, a: any) => Promise.all(a.ids.map((id: string) => ctx.auth.accountExists(id))) });
export const who = query({ args: {}, handler: async (ctx: any) => ctx.auth.getUserIdentity() });
export const language = query({ args: {}, handler: async () => {
  const tricky: any[] = [];
  const t = (f: () => any) => { try { tricky.push(f()); } catch (e: any) { tricky.push(e.name + ': ' + e.message); } };
  t(() => [3, 1, 2].toSorted()); t(() => Object.groupBy([1, 2, 3], (x: number) => (x % 2 ? 'odd' : 'even'))); t(() => structuredClone(new Map([[1, 2]])).get(1));
  t(() => 'aXbX'.replaceAll('X', (m, i) => m + i)); t(() => 'é'.normalize('NFD').length); t(() => (0.1 + 0.2).toFixed(20)); t(() => new Date(86400000).toISOString());
  t(() => Array.from('a👍b')); t(() => encodeURIComponent('ä/ß')); t(() => new URL('../x?y=1&y=2#z', 'https://a.example/b/c').href); t(() => [...new URLSearchParams('a=1&a=2&b=%20')]);
  t(() => btoa('hello') + atob('aGk=')); t(() => new TextDecoder().decode(new TextEncoder().encode('zß水'))); t(() => /(?<y>\d{4})-(?<m>\d\d)/u.exec('on 2024-05')!.groups!.m); t(() => 'x'.padStart(4, 'ab'));
  t(() => (123456789n ** 3n).toString()); t(() => Number('0x1f') + parseInt('12px') + Number('')); t(() => JSON.stringify({ a: [undefined, () => 1], b: undefined, c: new Date(0) }, null, 1));
  t(() => [1, [2, [3, [4]]]].flat(Infinity)); t(() => { class A { static x = 1; #p = 2; get p() { return this.#p; } } return new A().p + A.x; }); t(() => (null as any).x); t(() => { label: for (let i = 0; ; i++) { for (;;) { if (i > 2) break label; break; } } return 'ok'; });
  t(() => new Intl.NumberFormat('en-US').format(1234.5)); t(() => (1234.5).toLocaleString()); t(() => typeof crypto + typeof fetch + typeof setTimeout + typeof process); t(() => [NaN, -0].includes(NaN)); t(() => new Set([1, 2]).size); t(() => 'b,a'.split(',').sort().join()); t(() => Object.entries({ b: 1, 2: 2, a: 3, 1: 4 }));
  t(() => [..."ab"].entries().next().value); t(() => { const { a = 1, ...r } = { b: 2, c: 3 } as any; return [a, r]; }); t(() => `${[1, 2]}${{}}`); t(() => [10, 9, 1].sort()); t(() => new Error('m', { cause: 'c' }).cause); t(() => Array(3).fill(0).map((_, i) => i)); t(() => 5 % -3); t(() => 2 ** 53 + 1); t(() => (25).toString(36)); t(() => Math.max()); t(() => new Uint8Array([1, 2, 3]).subarray(1).length);
  return JSON.stringify(tricky);
} });

export const add = internalQuery({ args: { a: v.number(), b: v.number() }, returns: v.number(), handler: async (_: any, a: any) => a.a + a.b });
export const failing = internalAction({ args: {}, handler: async () => { throw new ApplicationError('not_found', { deep: true }); } });
export const act = action({ args: { do: v.string(), url: v.optional(v.string()) }, handler: async (ctx: any, a: any) => {
  try {
    if (a.do === 'sum') return ctx.runQuery(internal.things.add, { a: 1, b: 2 });
    if (a.do === 'write') return ctx.runMutation(internal.data.note, { text: 'from an action' });
    if (a.do === 'app') return await ctx.runAction(internal.things.failing, {});
    if (a.do === 'wrong kind') return await ctx.runMutation(internal.things.add, { a: 1, b: 2 });
    if (a.do === 'bad args') return await ctx.runQuery(internal.things.add, { a: 'x', b: 2 });
    if (a.do === 'loop') { let n = 0; for (;;) { await ctx.runQuery(internal.things.add, { a: 1, b: 2 }); n++; } }
    if (a.do === 'recurse') return await ctx.runAction(api.things.act, { do: 'recurse' });
    if (a.do === 'db') return typeof ctx.db;
    if (a.do === 'http') { const r = await ctx.http.send({ url: a.url, method: 'POST', headers: { 'x-a': 'b' }, body: '{"q":1}' }); return { status: r.statusCode, body: new TextDecoder().decode(r.body), json: r.json, type: r.headers['Content-Type'] }; }
    if (a.do === 'bad http') return await ctx.http.send({ url: 'ftp://x' });
    if (a.do === 'email') return await ctx.email.send({ template: 'none', to: 'a@example.com' });
  } catch (e: any) { return `threw ${e.name}: ${e.message}; ${JSON.stringify(e.data ?? null)}`; }
  return null;
} });

export const later = mutation({ args: { ms: v.number(), text: v.string() }, handler: async (ctx: any, a: any) => ctx.scheduler.runAfter(a.ms, internal.data.note, { text: a.text }) });
export const doomed = mutation({ args: {}, handler: async (ctx: any) => ctx.scheduler.runAfter(0, internal.data.failing, {}) });
export const cancel = mutation({ args: { id: v.string() }, handler: async (ctx: any, a: any) => ctx.scheduler.cancel(a.id) });
export const badLater = mutation({ args: {}, handler: async (ctx: any) => { try { return await ctx.scheduler.runAfter(-1, internal.data.note, { text: 'x' }); } catch (e: any) { return e.message; } } });

export const uploadUrl = mutation({ args: {}, handler: async (ctx: any) => ctx.storage.generateUploadUrl() });
export const photoUrl = mutation({ args: {}, handler: async (ctx: any) => ctx.storage.generateUploadUrl({ table: 'photos', field: 'image' }) });
export const fileUrl = query({ args: { id: v.string(), mode: v.string() }, handler: async (ctx: any, a: any) => ctx.storage.getUrl(a.id, { mode: a.mode }) });
export const fileInfo = query({ args: { id: v.string() }, handler: async (ctx: any, a: any) => ctx.storage.getMetadata(a.id) });
export const fileGone = mutation({ args: { id: v.string() }, handler: async (ctx: any, a: any) => ctx.storage.delete(a.id) });

export const hook = httpAction({ route: { method: 'POST', path: 'hook/in' }, handler: async (ctx: any, r: any) => {
  const body = await r.text();
  return new Response(JSON.stringify({ body, type: r.headers.get('content-type'), q: [...new URL(r.url).searchParams], method: r.method, sum: await ctx.runQuery(internal.things.add, { a: 2, b: 2 }) }), { status: 201, headers: { 'content-type': 'application/json', 'x-mine': 'yes' } });
} });
export const page = httpAction({ route: { method: 'GET', path: 'page' }, handler: async () => new Response('<p>ä</p>', { headers: { 'content-type': 'text/html' } }) });
export const empty = httpAction({ route: { method: 'GET', path: 'empty' }, handler: async () => new Response(null, { status: 204 }) });
export const broken = httpAction({ route: { method: 'GET', path: 'broken' }, handler: async () => { throw new Error('secret'); } });
export const refused = httpAction({ route: { method: 'GET', path: 'refused' }, handler: async () => { throw new ApplicationError('forbidden', { a: 1 }); } });
