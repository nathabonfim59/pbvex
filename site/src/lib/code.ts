/** Marks comments, texts and keywords. Enough for the few samples on this page, and nothing else. */
export function mark(code: string): string {
  const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '';
  let at = 0;
  for (const m of code.matchAll(/((?<!:)\/\/.*|^#.*)|('[^'\n]*')|\b(import|from|export|default|const|return|await|async|new)\b/gm)) {
    out += `${safe(code.slice(at, m.index))}<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${safe(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + safe(code.slice(at));
}

// As in the quickstart of the documentation.
export const samples = [
  { name: 'schema.ts', says: 'Describe the data.', code: `import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  messages: defineTable({
    channel: v.string(),
    body: v.string(),
  }).index('by_channel', ['channel']),
});` },
  { name: 'messages.ts', says: 'Write functions that read and change it.', code: `import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const list = query({
  args: { channel: v.string() },
  handler: async (ctx, { channel }) =>
    ctx.db.query('messages')
      .withIndex('by_channel', (q) => q.eq('channel', channel))
      .collect(),
});

export const send = mutation({
  args: { channel: v.string(), body: v.string() },
  handler: (ctx, args) => ctx.db.insert('messages', args),
});` },
  { name: 'Chat.svelte', says: 'Use them, typed, from your pages.', code: `import { useQuery, getClient } from '@pbvex/svelte';
import { api } from '#pbvex/_generated/api';

const client = getClient();
const channel = 'general';

// Runs again when a message arrives.
const messages = useQuery(api.messages.list, { channel });

const send = (body: string) =>
  client.mutation(api.messages.send, { channel, body });` },
];
