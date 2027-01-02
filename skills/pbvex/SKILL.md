---
name: pbvex
description: Start here for any work with PBVex, a self-hosted TypeScript backend with tables, live queries, accounts, files and scheduling. Use to plan, build, debug or review an app under pbvex/, to choose a more specific PBVex skill, or to find the right page of the documentation.
---

# PBVex

An app is TypeScript in the directory `pbvex/`: a schema and functions. The command line bundles it and uploads it to a PBVex server, which is one program. The server keeps the data, runs the functions, and sends the results of live queries to clients.

## Check the version first

These skills describe version 2.0.0 and later.

```sh
npx pbvex --version
```

Up to 0.7.1 the server was built on PocketBase. Its hooks, collections, host migrations and Go packages are gone, so don't use advice, code or web pages about them. To move an app, read [Upgrading](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/upgrading.md). Install `pbvex` and all `@pbvex/…` packages in the same version: look at `npm view pbvex dist-tags` for what is there. The tag `next` only exists while a new version is being proven. A `pbvex` that is installed globally can be an old one, so call `npx pbvex` in the project.

## Where to look

1. The skill for the task, from the table below.
2. The [documentation](https://github.com/nathabonfim59/pbvex/tree/master/site/docs). Its commands and code are tested.
3. What is installed: `npx pbvex --help`, the types in `node_modules/pbvex`, and `pbvex/_generated`.

Search the web last. PBVex looks like Convex in many places, but isn't the same: don't assume that something from there exists.

| Task | Skill |
| --- | --- |
| Schema, functions, reading data, permissions, HTTP, webhooks, emails, schedules, migrations | `pbvex-backend` |
| Accounts, signing in, sessions | `pbvex-auth` |
| Files and images | `pbvex-storage` |
| Parts with their own tables, and secrets | `pbvex-components` |
| Calls from a browser or Node.js, and errors | `pbvex-client` |
| Live queries and their connection | `pbvex-realtime` |
| React, or Svelte 5 | `pbvex-react`, `pbvex-svelte` |
| A first server, step by step | `pbvex-deployment` |
| A running server: databases, backups, new versions, limits, trouble | `pbvex-operations` |
| The source of PBVex itself | `pbvex-internals`, `pbvex-protocol` |

## A change to an app

1. Keep `npx pbvex dev` running. It starts a server on this machine, uploads after each change, and writes `pbvex/_generated`. It needs no token, and neither do other commands for that server while it runs.
2. Change `pbvex/schema.ts` and the functions. If stored documents don't fit a new schema, the server refuses it and changes nothing. Then write a [migration](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/schema.md#changes-that-dont).
3. Import `api` and `internal` from `pbvex/_generated/api`, never write names of functions by hand.
4. Check it: `npx pbvex typecheck` and `npx pbvex build --check` need no server. [Testing](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/testing.md) shows tests against a real one that is thrown away afterwards.

## Rules that hold everywhere

- **Everybody can call an exported `query`, `mutation`, `action` or `httpAction`, with any arguments.** Each one has to check who calls and whether they may. What only follows a check belongs in an `internal…` function.
- Functions don't run in Node.js. There is no `fetch`, `process`, npm package or Node module in them.
- Don't edit `pbvex/_generated` or a migration that has run. Commit both.
- Don't put secrets into `pbvex/`: that code is uploaded. Don't ask for them in the chat either.
- `deploy` and `rollback` to a real server change what people use. Ask first.
