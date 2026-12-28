import { ApplicationError, internalMutation, mutation, query } from 'pbvex/server';
import { v } from 'pbvex/values';

const item = v.object({
  n: v.number(), group: v.string(),
  rank: v.optional(v.union(v.number(), v.string(), v.boolean(), v.null())),
  big: v.optional(v.int64()), raw: v.optional(v.bytes()), flag: v.defaulted(v.boolean(), false),
  meta: v.optional(v.object({ category: v.string(), size: v.optional(v.number()) })),
  tags: v.optional(v.array(v.string())), counts: v.optional(v.record(v.string(), v.number())),
});

export const add = mutation({ args: { items: v.array(item) }, returns: v.array(v.id('items')), handler: async (ctx: any, a: any) => { const out = []; for (const i of a.items) out.push(await ctx.db.insert('items', i)); return out; } });
export const get = query({ args: { id: v.id('items') }, handler: async (ctx: any, a: any) => ctx.db.get(a.id) });
export const patch = mutation({ args: { id: v.id('items'), with: v.any() }, handler: async (ctx: any, a: any) => { await ctx.db.patch(a.id, a.with); return ctx.db.get(a.id); } });
export const unset = mutation({ args: { id: v.id('items') }, handler: async (ctx: any, a: any) => { await ctx.db.patch(a.id, { rank: undefined, tags: undefined }); return ctx.db.get(a.id); } });
export const replace = mutation({ args: { id: v.id('items'), with: v.any() }, handler: async (ctx: any, a: any) => { await ctx.db.replace(a.id, a.with); return ctx.db.get(a.id); } });
export const remove = mutation({ args: { id: v.id('items') }, handler: async (ctx: any, a: any) => { await ctx.db.delete(a.id); return ctx.db.get(a.id); } });
export const link = mutation({ args: { item: v.id('items'), label: v.string() }, handler: async (ctx: any, a: any) => ctx.db.insert('links', a) });
export const linked = query({ args: { item: v.id('items') }, handler: async (ctx: any, a: any) => Promise.all((await ctx.db.query('links').withIndex('by_item', (q: any) => q.eq('item', a.item)).collect()).map(async (l: any) => ({ label: l.label, item: await ctx.db.get(l.item) }))) });
export const normalize = query({ args: { table: v.string(), id: v.string() }, handler: async (ctx: any, a: any) => ctx.db.normalizeId(a.table, a.id) });
export const undo = mutation({ args: { how: v.string() }, handler: async (ctx: any, a: any) => {
  await ctx.db.insert('log', { text: 'must not stay' });
  if (a.how === 'app') throw new ApplicationError('conflict', { why: 'asked to', big: 5n });
  if (a.how === 'plain') throw new Error('secret detail');
  if (a.how === 'value') return { f: () => 1 } as any;
  if (a.how === 'bad insert') await ctx.db.insert('log', { text: 5 });
  if (a.how === 'extra field') await ctx.db.insert('log', { text: 'x', other: 1 });
  if (a.how === 'system field') await ctx.db.insert('log', { text: 'x', _id: 'y' });
  if (a.how === 'table') await ctx.db.insert('nothing', { text: 'x' });
  if (a.how === 'caught') { try { await ctx.db.insert('log', { text: 5 }); } catch (e: any) { return String(e.message); } }
  return null;
} });
export const note = internalMutation({ args: { text: v.string() }, handler: async (ctx: any, a: any) => { await ctx.db.insert('log', { text: a.text }); return a.text; } });
export const failing = internalMutation({ args: {}, handler: async () => { throw new Error('always'); } });
export const notes = query({ args: {}, returns: v.array(v.string()), handler: async (ctx: any) => (await ctx.db.query('log').collect()).map((l: any) => l.text) });

const compare = (q: any, f: any): any => {
  const [op, ...rest] = f;
  if (op === 'field') return q.field(rest[0]);
  if (op === 'lit') return rest[0];
  if (op === 'int') return BigInt(rest[0]);
  return q[op](...rest.map((x: any) => compare(q, x)));
};
/** Runs a query that is described as data, so that a test can make up any number of them. */
export const search = query({ args: { spec: v.string() }, handler: async (ctx: any, a: any) => {
  const s = JSON.parse(a.spec);
  try {
    let q = ctx.db.query(s.table ?? 'items');
    if (s.index) q = q.withIndex(s.index, (r: any) => { for (const [op, f, x] of s.range ?? []) r = r[op](f, x && x.int ? BigInt(x.int) : x); return r; });
    else if (s.scan) q = q.fullTableScan();
    if (s.filter) q = q.filter((r: any) => compare(r, s.filter));
    if (s.order) q = q.order(s.order);
    if (s.end === 'first') return (await q.first())?.n ?? null;
    if (s.end === 'unique') return (await q.unique())?.n ?? null;
    if (s.end === 'take') return (await q.take(s.count)).map((d: any) => d.n);
    if (s.end === 'pages') {
      const pages = []; let cursor = null;
      for (let i = 0; i < 40; i++) { const p: any = await q.paginate({ cursor, numItems: s.count }); pages.push([p.isDone, p.page.map((d: any) => d.n), p.continueCursor === '']); if (p.isDone) break; cursor = p.continueCursor; }
      return pages;
    }
    return (await q.collect()).map((d: any) => d.n);
  } catch (e: any) { return 'threw ' + e.message; }
} });
