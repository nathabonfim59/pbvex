# Client

Call functions from a browser, Node.js, or anything else that runs JavaScript.

`@pbvex/client` is what the other packages are built on. [Getting started](getting-started.md#call-it) shows calls and live queries.

```ts example
const client = new Client('https://app.example.com');

await client.query(api.messages.list, { channel: 'general' });
await client.mutation(api.messages.send, { channel: 'general', body: 'Hello' });
await client.action(api.status.post, { url: 'https://example.com' });
```

| Option | Default | Meaning |
| --- | --- | --- |
| `timeoutMs` | `30000` | How long a call may take |
| `authStore` | `LocalAuthStore` | Where the session is kept: `localStorage` in a browser, otherwise memory |
| `auth` | none | A token, or a function that gives one, instead of the session in `authStore` |
| `fetch` | the built-in one | Used for all requests |

A call takes `{ timeoutMs, auth, signal }` as its last argument, and `signal` can cancel it. That doesn't undo a mutation that the server has already begun.

## Errors

```ts errors.ts
import { Client, PBVexError } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');

try {
  await client.query(api.rooms.open, { name: 'attic' });
} catch (error) {
  if (!(error instanceof PBVexError)) throw error;
  console.log(error.code, error.data);
}
```

```sh
node errors.ts
```

```text output
not_found { room: 'attic' }
```

| Error | When |
| --- | --- |
| `PBVexError` | The server answered with an error. `code` is the category of your `ApplicationError`, or `bad_request` for wrong arguments and `internal` for everything that you didn't expect. `requestId` finds it in the log |
| `AuthApiError` | Signing in or changing an account failed. It has `status` and `response` |
| others | The server couldn't be reached, or took too long |

A mutation isn't repeated by itself when the connection is lost, and it may have happened. Ask before you send it again.

## Live queries

All live queries of a client share one connection. `watch` gives a function that ends it:

```ts example
const stop = client.watch(api.messages.list, { channel: 'general' }, {
  onUpdate: ({ data, error, isLoading }) => { … },
  onConnectionStateChange: (state) => { … },
});
```

`state` is `connecting`, `connected`, `reconnecting` or `disconnected`. After a lost connection the client tries again five times, with longer and longer waits, and then reports an error. `client.close()` ends all live queries.

## Sessions

After signing in, the client sends the session with each call, and live queries change to the new account. [Sign-in](sign-in.md) has the ways to do it.

```ts example
client.authStore.record;                          // the account, or null
client.authStore.onChange((token, record) => { … });
client.authStore.clear();                         // sign out
```

On a server that renders pages for many people, make a new client for each request, with `new AuthStore()` in `authStore`. A shared one would mix up their sessions.

## Without the packages

Other languages and small devices need only HTTP. The server knows each function by a name that this prints:

```ts names.ts
import { api } from '#pbvex/_generated/api';

console.log(api.messages.list._path);
```

```sh
NAME=$(node names.ts)
curl http://127.0.0.1:8090/api/pbvex/call --json "{\"name\": \"$NAME\", \"args\": {\"channel\": \"general\"}}"
```

```text output
{"result":[
```

This works for queries, mutations and actions. Someone who is signed in also sends `Authorization: Bearer` and their token.

A live query is a stream of events. Its `id` is the SHA-256 of `v1`, the name and the arguments, with the keys in alphabetical order and without spaces:

```sh
NAME=$(node names.ts)
ARGS='{"channel":"general"}'
ID=$(printf %s "v1:$NAME:$ARGS" | sha256sum | cut -d' ' -f1)
curl -sN -m 2 http://127.0.0.1:8090/api/pbvex/realtime \
  -H 'Accept: text/event-stream' \
  --json "{\"id\": \"$ID\", \"path\": \"$NAME\", \"args\": $ARGS}" || true
```

```text output
"op":"subscribe"
"op":"message","payload":[
```

Each `message` has the whole result, and comes only when that has changed. `-m 2` ends the example after two seconds; without it, the stream stays open, also when you upload a new version of your app. If it breaks, connect again. An `EventSource` in a browser can ask too, with `id`, `path` and `args` in the address, but only without signing in. A browser opens about six such streams to one server, so use the client for more.
