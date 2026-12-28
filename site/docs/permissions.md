# Permissions

Decide in your functions who may see and change what.

Everybody can call the functions that you export, with any arguments. So each of them has to find out [who calls](sign-in.md) and whether that account may do this. Hiding a button isn't enough.

## Things that belong to an account

Store the `tokenIdentifier` of the owner. It is unique across all groups of accounts and never changes, while a name or an email can.

```ts pbvex/schema.ts#tables
  notes: defineTable({
    owner: v.string(),
    body: v.string(),
  }).index('by_owner', ['owner']),
  members: defineTable({
    team: v.string(),
    account: v.string(),
    role: v.union(v.literal('member'), v.literal('admin')),
  }).index('by_team', ['team', 'account']),
```

A function of your own saves you from writing the check again and again:

```ts pbvex/lib/who.ts
import { ApplicationError, type AuthContext } from 'pbvex/server';

export async function caller(ctx: { auth: AuthContext }): Promise<string> {
  const who = await ctx.auth.getUserIdentity();
  if (!who) throw new ApplicationError('unauthorized', {});
  return who.tokenIdentifier;
}
```

```ts pbvex/notes.ts
import { ApplicationError } from 'pbvex/server';
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';
import { caller } from './lib/who';

export const add = mutation({
  args: { body: v.string() },
  returns: v.id('notes'),
  handler: async (ctx, args) =>
    ctx.db.insert('notes', { owner: await caller(ctx), body: args.body }),
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const owner = await caller(ctx);
    return ctx.db.query('notes').withIndex('by_owner', (q) => q.eq('owner', owner)).take(100);
  },
});

export const remove = mutation({
  args: { id: v.id('notes') },
  handler: async (ctx, args) => {
    const owner = await caller(ctx);
    const note = await ctx.db.get(args.id);
    if (!note || note.owner !== owner) throw new ApplicationError('not_found', {});
    await ctx.db.delete(note._id);
  },
});
```

- `mine` asks the index for the notes of the caller. It doesn't read all notes and leave some out.
- `remove` gives the same answer for a note of somebody else as for one that doesn't exist, so nobody learns which ids are real.
- Never take the owner from the arguments. The caller chooses those.

## Teams and roles

Keep who belongs to what in a table, and look there each time:

```ts pbvex/teams.ts
import { ApplicationError } from 'pbvex/server';
import { mutation, type MutationCtx, type QueryCtx } from './_generated/server';
import { v } from 'pbvex/values';
import { caller } from './lib/who';

async function requireAdmin(ctx: QueryCtx | MutationCtx, team: string) {
  const account = await caller(ctx);
  const member = await ctx.db
    .query('members')
    .withIndex('by_team', (q) => q.eq('team', team).eq('account', account))
    .unique();
  if (member?.role !== 'admin') throw new ApplicationError('forbidden', {});
}

export const create = mutation({
  args: { team: v.string() },
  handler: async (ctx, args) => {
    const account = await caller(ctx);
    const taken = await ctx.db
      .query('members').withIndex('by_team', (q) => q.eq('team', args.team)).first();
    if (taken) throw new ApplicationError('conflict', {});
    await ctx.db.insert('members', { team: args.team, account, role: 'admin' });
  },
});

export const invite = mutation({
  args: { team: v.string(), account: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.team);
    await ctx.db.insert('members', { ...args, role: 'member' });
  },
});
```

When somebody leaves the team, their row is gone, and so is their access: also for a live query that is open, which runs again after the change.

## Other ways in

- Check in the query itself, not in the page. Live queries run it again as the same account.
- Functions that a function calls see the same account. [Scheduled](scheduling.md) ones see nobody.
- An `httpAction` answers everybody. Check the signature of [webhooks](webhooks.md).
- Links to files don't ask your functions again. Check before you [make one](files.md).
- Administrators can see and change everything in the [dashboard](dashboard.md).
