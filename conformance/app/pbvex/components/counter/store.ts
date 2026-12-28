import { defineComponentFns } from 'pbvex/server';
import { v } from 'pbvex/values';
import { counter } from './component.js';

const fns = defineComponentFns(counter);
export const push = fns.mutation({ args: { value: v.string() }, returns: v.id('entries'), handler: async (ctx, a) => ctx.db.insert('entries', { value: a.value }) });
export const all = fns.query({ args: {}, returns: v.array(v.string()), handler: async (ctx) => (await ctx.db.query('entries').collect()).map((e) => e.value) });
export const root = fns.query({ args: {}, returns: v.string(), handler: async (ctx: any) => { try { await ctx.db.query('items').collect(); return 'reached'; } catch (e: any) { return e.message; } } });
