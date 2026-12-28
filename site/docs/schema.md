# Schema

What your tables hold, and how to change it when there is data.

`pbvex/schema.ts` lists the tables. Each document also gets `_id` and `_creationTime`, in milliseconds, from the server.

```ts pbvex/schema.ts
import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  messages: defineTable({
    channel: v.string(),
    body: v.string(),
    likes: v.defaulted(v.number(), 0),
    replyTo: v.optional(v.id('messages')),
  }).index('by_channel', ['channel']),
});
```

| Validator | Accepts |
| --- | --- |
| `v.string()`, `v.number()`, `v.boolean()`, `v.null()` | the plain types |
| `v.int64()`, `v.bytes()` | a `bigint`, binary data |
| `v.id('messages')` | the id of a document in that table |
| `v.array(…)`, `v.object({ … })`, `v.record(…, …)` | lists, fixed fields, free keys |
| `v.union(…)`, `v.literal('done')` | one of several |
| `v.optional(…)`, `v.defaulted(…, value)` | may be missing; filled in when missing |
| `v.any()` | anything |
| `v.image({ … })` | the id of an [image](images.md) |

The same validators describe arguments and results of functions. [Reading data](queries.md) is about indexes.

## Changes that just work

A new deployment checks every stored document of the tables that changed. If all of them fit, it goes live. New tables, new indexes, optional fields and fields with a default always fit, so with the schema above, `pbvex dev` uploads it and goes on.

## Changes that don't

Now every message shall have an author, and there are messages without one. Change the schema:

```ts pbvex/schema.ts
import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  messages: defineTable({
    channel: v.string(),
    body: v.string(),
    likes: v.defaulted(v.number(), 0),
    replyTo: v.optional(v.id('messages')),
    author: v.string(),
  }).index('by_channel', ['channel']),
});
```

The function that writes messages has to agree with it:

```ts pbvex/messages.ts
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const list = query({
  args: { channel: v.string() },
  returns: v.array(v.string()),
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query('messages')
      .withIndex('by_channel', (q) => q.eq('channel', args.channel))
      .collect();
    return messages.map((message) => `${message.author}: ${message.body}`);
  },
});

export const send = mutation({
  args: { channel: v.string(), body: v.string() },
  returns: v.id('messages'),
  handler: async (ctx, args) => ctx.db.insert('messages', { ...args, author: 'somebody' }),
});
```

The server refuses this, says which field is in the way, and changes nothing. What was active stays active. `pbvex dev` prints:

```text dev
field "author": missing, expected a string
```

Write a migration. While `pbvex dev` runs, this compares your schema with the active one, and makes a file for it:

```sh
npx pbvex migrations create add_author --table messages
```

`--target production` compares with another server, for which you need a [token](command-line.md#tokens).

The file is in `pbvex/migrations/` and already has both shapes, `from` and `to`. Fill in the two functions at its end. `up` turns an old document into a new one, and `down` goes back:

```ts pbvex/migrations/*_add_author.ts#up
  up: ({ _id, _creationTime, ...old }) => ({ ...old, author: 'unknown' }),
  down: ({ _id, _creationTime, author, ...rest }) => rest,
```

```sh
node try.ts
```

```text output
'unknown: Hello'
'somebody: Hello'
```

The migration, the new schema and the new code go live in one transaction. Keep the file, and don't change it once it has run: the server knows its content.

- `up` and `down` only see the document. They can't use the database or the network.
- One deployment can change at most 10,000 documents and 64 MiB. If a table has more, make the new field optional and fill it in with a function, some documents at a time.

## Going back

`npx pbvex rollback`, or "Go back to it" on the Deployments page of the [dashboard](dashboard.md), returns to the deployment before and runs the `down` functions. The server keeps the last ten deployments that aren't active.
