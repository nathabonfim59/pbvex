---
name: pbvex-components
description: Make or use PBVex components, which are parts of an app with their own tables, functions, arguments and secrets. Use for defineComponent, defineComponentFns, defineApp, mount, pbvex/app.ts, and whenever a function needs an API key or another secret from the environment.
---

# PBVex components

A component is a directory with functions, and optionally tables, arguments and secrets. `pbvex/app.ts` mounts it under a name. [Components](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/components.md) has a complete one.

**It is also the only way to read a secret.** Other functions have no environment. Addresses belong into `args` and not into the code: a test can then replace them in `app.ts` and point the component at an imitation. For a single API key, make a small component whose one internal action calls the service.

```ts
export const notify = defineComponent({
  modulePaths: ['functions.ts'],
  args: v.object({ address: v.string() }),
  env: { KEY: { type: 'envVar', name: 'NOTIFY_KEY' } },
});
export const fns = defineComponentFns(notify);
```

```ts
export default defineApp({
  components: [mount(notify, 'team', { args: { address: 'https://hooks.example.com/chat' } })],
});
```

- Write its functions with `fns.query`, `fns.internalAction` and so on, from `defineComponentFns`. They have `ctx.args` and `ctx.env`.
- Call them as `internal.components.team.functions.post`: the name of the mount, the file, the export. `api.components…` has the public ones, which every client can call too.
- A component has no `httpAction`. Write that in the app, and let it call the component, as in [Webhooks](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/webhooks.md).
- Other parts of the app can't reach its tables, only its functions. Give back what is needed, never the secret.

## Secrets

`env` names a variable of the server. Its value never goes into the code, the arguments of a mount, or `pbvex.config.ts`. Set it where the server is started, on your machine before `npx pbvex dev`, and on a real server as in [Self-hosting](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md). A call fails if it isn't set, and the log says which one. That holds for every function of the component, so put secrets that are set independently into components of their own. A new value needs a restart.

## Names are data

Each mount has its own tables. If you rename a mount, it starts empty, and the old data waits for the old name. Ids from one mount don't work in another. Migrations don't change tables of components, so add new fields there with `v.optional` or `v.defaulted`.
