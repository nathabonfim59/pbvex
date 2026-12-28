# Functions

Queries, mutations and actions, and what they can do.

Every file in `pbvex/` can export functions. `api.messages.send` is the export `send` of `pbvex/messages.ts`, and `api.billing.invoices.list` that of `pbvex/billing/invoices.ts`. Arguments are checked before a function runs, and its result before it is sent.

| Kind | Can do | Runs |
| --- | --- | --- |
| `query` | read the database | when called, and again when its result may have changed |
| `mutation` | read and write | in one transaction: all of it happens, or none |
| `action` | call other services, and run queries and mutations | without a transaction |
| `httpAction` | answer a plain HTTP request | like an action |

## Internal functions

`internalQuery`, `internalMutation` and `internalAction` can't be called by clients, only by other functions. They are in `internal` instead of `api`:

```ts pbvex/cleanup.ts
import { internalMutation } from './_generated/server';
import { v } from 'pbvex/values';

export const clear = internalMutation({
  args: { channel: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const old = await ctx.db
      .query('messages')
      .withIndex('by_channel', (q) => q.eq('channel', args.channel))
      .take(100);
    for (const message of old) await ctx.db.delete(message._id);
    return old.length;
  },
});
```

[Scheduling](scheduling.md) uses this one.

## Other services

Only actions can reach the network, with `ctx.http.send`. They have no `ctx.db`; they call queries and mutations, each of which is a transaction of its own.

```ts pbvex/status.ts
import { action } from './_generated/server';
import { v } from 'pbvex/values';
import { api } from './_generated/api';

export const post = action({
  args: { url: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const response = await ctx.http.send({ url: args.url, timeoutMs: 5000 });
    await ctx.runMutation(api.messages.send, {
      channel: 'status',
      body: `${args.url} answered ${response.statusCode}`,
    });
    return response.statusCode;
  },
});
```

`send` takes `url`, `method`, `headers`, `body` and `timeoutMs`, and gives `statusCode`, `headers`, `body` as bytes, and `json`, which is `null` if the answer isn't JSON. It doesn't follow redirects, and it speaks TLS 1.3 only.

**In a real app, don't let callers choose the address.** The server can reach machines that they can't. For keys to other services, see [Components](components.md#secrets).

## HTTP

An `httpAction` answers under `/api/pbvex/`. Use it for [webhooks](webhooks.md) and for whatever doesn't speak PBVex.

```ts pbvex/hooks.ts
import { Response } from 'pbvex/server';
import { httpAction } from './_generated/server';
import { api } from './_generated/api';

export const incoming = httpAction({
  route: { method: 'POST', path: 'hooks/incoming' },
  handler: async (ctx, request) => {
    const body = await request.text();
    await ctx.runMutation(api.messages.send, { channel: 'hooks', body });
    return new Response('thanks', { status: 200 });
  },
});
```

```sh
curl -s http://127.0.0.1:8090/api/pbvex/hooks/incoming --data 'it works'
```

```text output
thanks
```

With `pathPrefix: 'hooks/'` instead of `path`, it answers everything below. Pages of other sites may call it too: the server allows every origin, and answers preflight requests itself.

`request` has the `method`, the `url`, the `headers`, and the body as it came with `text()`, `json()` or, byte for byte, `arrayBuffer()`.

Anybody can call this address, so check who does. [Webhooks](webhooks.md) shows how, for services that sign what they send.

## Errors

When a function throws, the caller only learns that it failed. The details are in the log, and in the [dashboard](dashboard.md). To tell the caller something, throw an `ApplicationError` with a category and data:

```ts pbvex/rooms.ts
import { ApplicationError } from 'pbvex/server';
import { query } from './_generated/server';
import { v } from 'pbvex/values';

export const open = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    throw new ApplicationError('not_found', { room: args.name });
  },
});
```

The categories are `bad_request`, `unauthorized`, `forbidden`, `not_found` and `conflict`. The [client](client.md#errors) throws a `PBVexError`, whose `code` is the category and whose `data` is what you gave.

## What the code can use

Functions run in an engine inside the server, not in Node.js.

- There are `URL`, `URLSearchParams`, `Request`, `Response`, `Headers`, `TextEncoder`, `TextDecoder`, `structuredClone`, `atob`, `btoa`, `console`, timers, `crypto.randomUUID`, `crypto.getRandomValues`, and of `crypto.subtle` [the hashes and HMAC](webhooks.md#what-crypto-subtle-can-do). There is no `fetch`, `process` or `Intl`. The file `pbvex/tsconfig.json`, which `init` makes, tells your editor exactly that.
- They can import `pbvex/server`, `pbvex/values` and other TypeScript files of yours by a relative path, but no npm packages and no JSON.
- Four names in `pbvex/` have a meaning: `schema.ts` for [tables](schema.md), `crons.ts` for [schedules](scheduling.md#on-a-calendar), `app.ts` for [components](components.md) and `emails/` for [texts of emails](emails.md). Files that end in `.test.ts` are left out.
- Arguments and results can be plain objects, lists, strings, finite numbers, `bigint`, booleans, `null` and `ArrayBuffer`. A `Date`, `Map` or class can't be sent: send a number or a string instead.

How long and how much is in [Limits](limits.md).
