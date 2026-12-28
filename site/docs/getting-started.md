# Getting started

From an empty directory to an app that stores messages.

You need Node.js 20.19 or later, on Linux, macOS 15 or later, or, as an experiment, Windows.

## Make an app

```sh
mkdir chat
cd chat
npm init -y
npm pkg set type=module
npm install --save-dev pbvex
npm install @pbvex/client
npx pbvex init
```

This makes the directory `pbvex/` with a schema, two functions and the address of the server, `http://127.0.0.1:8090`. Replace the first two with ones that do something:

```ts pbvex/schema.ts
import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  messages: defineTable({
    channel: v.string(),
    body: v.string(),
  }).index('by_channel', ['channel']),
});
```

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
    return messages.map((message) => message.body);
  },
});

export const send = mutation({
  args: { channel: v.string(), body: v.string() },
  returns: v.id('messages'),
  handler: async (ctx, args) => ctx.db.insert('messages', args),
});
```

## Start it

Leave this running in a terminal of its own:

```sh server
npx pbvex dev
```

It starts a server on your machine, uploads your app to it, and uploads it again after each change. It also writes the names and types of your tables and functions to `pbvex/_generated`. The data is in `.pbvex/dev`: delete that directory to start empty.

## Call it

```ts try.ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');

await client.mutation(api.messages.send, { channel: 'general', body: 'Hello' });
console.log(await client.query(api.messages.list, { channel: 'general' }));
```

Node.js 22.18 and later run TypeScript as it is:

```sh
node try.ts
```

```text output
[ 'Hello' ]
```

`api` is generated from your functions, so your editor knows their arguments and results. Import it with the `#`, which `init` has set up in `package.json`: without it, `pbvex/…` is the npm package.

To hear about changes, watch a query instead of asking once. `onUpdate` runs when the first result is there, and again whenever the result changes:

```ts watch.ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');

const stop = client.watch(api.messages.list, { channel: 'general' }, {
  onUpdate: ({ data }) => {
    if (data) console.log(data);
  },
});

setTimeout(stop, 2000);
```

```sh
node watch.ts
```

```text output
[ 'Hello' ]
```

## Where to go from here

- Write more of the app: [Functions](functions.md), [Schema](schema.md) and [Reading data](queries.md).
- Use it from pages: [Client](client.md), [React](react.md) and [Svelte](svelte.md).
- Look at the data in the [dashboard](dashboard.md), which `pbvex dev` serves at `http://127.0.0.1:8090/_/`.
- Put it on a machine of your own: [Self-hosting](self-hosting.md).

## With a coding assistant

The repository has [skills](https://github.com/nathabonfim59/pbvex/tree/master/skills), which teach assistants such as Claude Code and Codex how to use PBVex. This adds them to your project:

```sh example
npx skills add nathabonfim59/pbvex --skill '*'
```

[`skills`](https://github.com/vercel-labs/skills) is a program of somebody else. It asks for which assistants you want them, and `npx skills update` gets newer ones. You can also copy the directories yourself. Those in the repository fit version 1.2.0 and later.
