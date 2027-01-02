---
name: pbvex-backend
description: Write or review the backend of a PBVex app under pbvex/. Covers the schema, validators, queries with indexes and pages, mutations, actions, internal functions, permissions, ApplicationError, HTTP endpoints, signed webhooks with crypto.subtle, emails, scheduling, crons, migrations and generated references.
---

# The backend of a PBVex app

The code is in `pbvex/`. `api.messages.send` is the export `send` of `pbvex/messages.ts`, so moving or renaming a file changes what clients call.

```ts
import { ApplicationError } from 'pbvex/server';
import { v } from 'pbvex/values';
import { mutation } from './_generated/server';

export const rename = mutation({
  args: { id: v.id('rooms'), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const who = await ctx.auth.getUserIdentity();
    if (!who) throw new ApplicationError('unauthorized', {});
    const room = await ctx.db.get(args.id);
    if (!room || room.owner !== who.tokenIdentifier) throw new ApplicationError('not_found', {});
    await ctx.db.patch(args.id, { name: args.name });
    return null;
  },
});
```

Import `query`, `mutation`, `action`, `httpAction` and their `internal…` forms from `_generated/server`, not from `pbvex/server`: only those know your tables.

## Which kind of function

| Kind | Has | Doesn't have |
| --- | --- | --- |
| `query` | `ctx.db` to read. Clients can watch it | writing, the scheduler |
| `mutation` | `ctx.db`, `ctx.scheduler`, all in one transaction | `ctx.http`, `ctx.email` |
| `action` | `ctx.http`, `ctx.email`, `ctx.scheduler`, `ctx.runQuery`, `ctx.runMutation`, `ctx.runAction` | `ctx.db`, a transaction |
| `httpAction` | the same as an action, for plain HTTP requests | |

Each `ctx.runMutation` of an action is a transaction of its own. What has to happen together belongs in one mutation. More in [Functions](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/functions.md).

## Arguments and results

- Declare `args` and `returns`. Without `returns` anything goes, and clients get the type `any`.
- `v.object` refuses fields that it doesn't name, and doesn't remove them. Build the object that you return, or use `schema.tables.rooms.documentValidator`, which has `_id` and `_creationTime` too. Validators of objects have `pick`, `omit`, `extend` and `partial`.
- `v.optional` means that a field may be missing, not that it may be `null`.
- Values are plain objects, lists, strings, finite numbers, `bigint`, booleans, `null` and `ArrayBuffer`. For a `Date` send a number.

## Permissions

Read [Permissions](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/permissions.md) before you write functions for accounts.

- Take the caller from `ctx.auth.getUserIdentity()`, never from the arguments. Store `tokenIdentifier` as the owner: it is unique and never changes, unlike an email.
- Look up memberships and roles in a table each time. An id that passes `v.id('rooms')` says nothing about who may see that room.
- Check in the query itself, also for live queries. Let an index find what belongs to the caller, instead of reading everything and leaving some out.
- **Put what only follows a check into an `internalMutation`.** An action or `httpAction` that checks something and then calls `api.…` has left a door open: clients can call that function without the check. Use `internal.…`.
- Scheduled functions run as nobody. Pass the id of the account, and check again.

## Errors

Throw `ApplicationError` for what the caller should know: `bad_request` (400), `unauthorized` (401, nobody is signed in), `forbidden` (403, signed in, but not allowed), `not_found` (404) or `conflict` (409). Its data goes to the client, so no secrets or answers of other services in it. The caller of any other error only learns that something failed, and the reason is in the log. An error in a mutation undoes the whole mutation.

## Reading data

- Read through an index: `.withIndex('by_owner', (q) => q.eq('owner', owner))`. Fields are used from the left, first any number of `eq`, then one range. Order comes from the index too.
- End with `first()`, `unique()`, `take(n)` or `paginate(…)`. `collect()` fails above 1,024 documents, so use it only for what stays small.
- `.filter()` looks at everything that the range found. Use it only for the rest.
- An index doesn't make values unique. Look in the mutation before you insert: that is safe, because no other mutation can come between.
- Nothing deletes related documents or files for you.
- For pages, declare `returns: paginationResultValidator(item)`, and give `continueCursor` back unchanged until `isDone`.

[Reading data](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/queries.md) has examples, and [Limits](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/limits.md) the numbers.

## Changing the schema

New tables, indexes, optional fields and `v.defaulted(…)` just work. For the rest, keep `npx pbvex dev` running and make a migration:

```sh
npx pbvex migrations create add_author --table messages
```

Fill in `up` and `down` in the new file. They are synchronous and see only one document, without `_id` and `_creationTime` in what they return. They run when the deployment is activated, and `down` when somebody goes back. One deployment can change 10,000 documents; for more, make the field optional and fill it in with a function. Migrations are for tables in `pbvex/schema.ts`, not for those of components. See [Schema](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/schema.md#changes-that-dont).

## Other services

- `ctx.http.send({ url, method, headers, body, timeoutMs })` in actions, not `fetch`. It doesn't follow redirects and speaks TLS 1.3 only. Never let callers choose the address.
- Keys for services belong into the environment of the server, which only [components](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/components.md#secrets) can read. See the skill `pbvex-components`.
- A mutation that has to cause a call or an email schedules an action. Then it only happens if the mutation was kept.
- Texts of emails are files in `pbvex/emails/`, sent with `ctx.email.send`: [Emails](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/emails.md).

## HTTP and webhooks

An `httpAction` answers under `/api/pbvex/`, with `Request` and `Response`. Anybody can call it.

For a service that signs its requests, start from the tested code in [Webhooks](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/webhooks.md). What often goes wrong:

- Read the body with `arrayBuffer()`, check the signature over those bytes, and parse them afterwards.
- Check with `crypto.subtle.verify`, not by comparing texts. `crypto.subtle` has SHA hashes and HMAC, nothing else.
- Keep the secret in a component. Save with an `internalMutation`.
- The same event can come twice. Keep its id, with an index, and leave out what is there.
- If the time is signed, refuse old requests.
- If the service sends a fixed token in a header instead of a signature, compare it inside the component: sign both texts with the token as the HMAC key and use `crypto.subtle.verify`.
- For payments, let the stored status decide, not the event. Compare the id and the amount with what you stored, and let a second event of the same kind change nothing. Give the page a button that asks the service itself, for an event that comes late.

## Later, and on a calendar

`ctx.scheduler.runAfter(5 * MINUTE_MS, internal.cleanup.clear, args)` and `runAt`, with `MINUTE_MS` and others from `pbvex/server`. Schedules are in `pbvex/crons.ts`, in UTC. **A job can run more than once**, so a second time must do no harm. It runs the code that was active when it was scheduled. See [Scheduling](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/scheduling.md).

## Long work, such as with a language model

A function has 30 seconds, and the whole server runs 5 jobs at a time. So split the work:

- One document per step, one scheduled `internalAction` per document, and an `internalMutation` that saves the answer. A live query then shows each part as soon as it is there, and counted steps are real progress.
- `ctx.http.send` waits for its answer. `Promise.all` over several is not faster: only several jobs run side by side.
- Don't schedule a hundred jobs at once, or everybody else waits behind them. Start 5, and let each one that ends start the next.
- Catch errors in the action, count tries in the document, and schedule the next try yourself with a growing delay. Schedule one more job as a watchdog that ends what never finished.
- An action has no npm packages, so take the text out of a PDF in the browser. Send it in parts: arguments may have 1 MiB.
- Save a round number with the work, and check it before writing. A late answer must not change a new run.

## What functions can use

`pbvex/tsconfig.json`, which `init` makes, has `"types": ["pbvex/globals"]`. With it, `npx pbvex typecheck` knows exactly what exists: `URL`, `Request`, `Response`, `TextEncoder`, `structuredClone`, `console`, timers, parts of `crypto` and a few more. There is no `fetch`, `process` or `Intl`, no npm package and no JSON import. If a type is missing, the thing is missing: don't declare it or cast around it. An app from before may lack that file: [Upgrading](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/upgrading.md#the-packages) has it.
