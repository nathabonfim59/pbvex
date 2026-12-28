import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  items: defineTable({
    n: v.number(),
    group: v.string(),
    rank: v.optional(v.union(v.number(), v.string(), v.boolean(), v.null())),
    big: v.optional(v.int64()),
    raw: v.optional(v.bytes()),
    flag: v.defaulted(v.boolean(), false),
    meta: v.optional(v.object({ category: v.string(), size: v.optional(v.number()) })),
    tags: v.optional(v.array(v.string())),
    counts: v.optional(v.record(v.string(), v.number())),
  })
    .index('by_group_n', ['group', 'n'])
    .index('by_rank', ['rank'])
    .index('by_category', ['meta.category', 'meta.size'])
    .index('by_big', ['big']),
  links: defineTable({ item: v.id('items'), label: v.string() }).index('by_item', ['item']),
  log: defineTable({ text: v.string() }).index('by_text', ['text']),
  photos: defineTable({ image: v.image({ thumbs: ['8x8', '0x6', '10x5f'], mimeTypes: ['image/png'] }) }),
});
