---
name: pbvex-client
description: Call a PBVex server with @pbvex/client from a browser, Node.js or any framework, or with plain HTTP from other languages. Covers typed calls, options, errors, cancelling, sessions and imports of the generated api.
---

# The PBVex client

```ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');
await client.mutation(api.messages.send, { channel: 'general', body: 'Hello' });
```

[Client](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/client.md) has the options and errors.

- **Import with the `#`.** `npx pbvex init` sets up `#pbvex/*` in `package.json`. Without it, `pbvex/_generated/api` looks in the npm package and isn't found.
- Clients can call only public functions, those in `api`. An `httpAction` is called with `fetch`, at its address.
- Make one client for a page or a program, and `close()` it when that ends. On a server that renders pages for many people, make one for each request, with `authStore: new AuthStore()`.
- A call takes `{ timeoutMs, auth, signal }` as its last argument. Cancelling doesn't undo a mutation that has begun.

## Errors

- `PBVexError` is an answer of the server. `code` is the category of an `ApplicationError`, such as `not_found`, or `bad_request` for wrong arguments and `internal` for everything unexpected. `data` is what the function gave. `requestId` finds the cause in the log of the server.
- `AuthApiError` comes from signing in and from changing accounts.
- Other errors mean that the server wasn't reached or took too long. **A mutation may have happened then.** Don't repeat it blindly.

If a call fails with `internal`, look into the log or the [dashboard](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/dashboard.md), not at the client.

## More

- Signing in: skill `pbvex-auth`. Live queries: `pbvex-realtime`. Uploads: `pbvex-storage`.
- Hooks for pages: `pbvex-react`, `pbvex-svelte`.
- Other languages: [Without the packages](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/client.md#without-the-packages) shows calls and live queries with `curl`.
