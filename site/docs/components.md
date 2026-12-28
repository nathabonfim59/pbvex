# Components

Parts with their own tables and settings, and the place for secrets.

A component is a directory with functions, and optionally tables, arguments and secrets. An app mounts it under a name, more than once if it wants. Each mount has its own data, and other parts of the app can only reach that through the functions of the component.

This one passes messages on to another service, and counts them:

```ts pbvex/components/notify/component.ts
import { defineComponent, defineComponentFns, defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export const notify = defineComponent({
  modulePaths: ['functions.ts'],
  args: v.object({ address: v.string() }),
  env: { KEY: { type: 'envVar', name: 'NOTIFY_KEY' } },
  schema: defineSchema({ sent: defineTable({ text: v.string() }) }),
});

export const fns = defineComponentFns(notify);
```

```ts pbvex/components/notify/functions.ts
import { fns } from './component';
import { v } from 'pbvex/values';

export const post = fns.internalAction({
  args: { text: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const response = await ctx.http.send({
      url: ctx.args.address,
      method: 'POST',
      headers: { authorization: `Bearer ${ctx.env.KEY}`, 'content-type': 'text/plain' },
      body: args.text,
    });
    return response.statusCode;
  },
});

export const record = fns.internalMutation({
  args: { text: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert('sent', args);
  },
});

export const count = fns.query({
  args: {},
  returns: v.number(),
  handler: async (ctx) => (await ctx.db.query('sent').take(1000)).length,
});
```

`pbvex/app.ts` mounts it:

```ts pbvex/app.ts
import { defineApp, mount } from 'pbvex/server';
import { notify } from './components/notify/component';

export default defineApp({
  components: [mount(notify, 'team', { args: { address: 'https://hooks.example.com/chat' } })],
});
```

Its functions are under the name of the mount:

```ts pbvex/announce.ts
import { internalAction } from './_generated/server';
import { v } from 'pbvex/values';
import { internal } from './_generated/api';

export const announce = internalAction({
  args: { text: v.string() },
  returns: v.number(),
  handler: async (ctx, args) => {
    const status = await ctx.runAction(internal.components.team.functions.post, args);
    if (status < 300) await ctx.runMutation(internal.components.team.functions.record, args);
    return status;
  },
});
```

If you rename a mount, it starts with empty tables. The data of the old name stays, and is there again when the name comes back.

## Secrets

Functions of an app can't read the environment of the server. Those of a component can, but only the variables that it names in `env`. That is where keys for other services belong: not in the code, which is uploaded, and not in the arguments of a mount.

Set the variable where the server is started. On your machine:

```sh server
NOTIFY_KEY=only-for-tests npx pbvex dev
```

On a real server, put it into `/etc/pbvex.env`, as [Self-hosting](self-hosting.md) shows. A call fails if its variable isn't set, and the log says which one. A new value needs a restart.

[Webhooks](webhooks.md) has a component that checks signatures with such a secret.
