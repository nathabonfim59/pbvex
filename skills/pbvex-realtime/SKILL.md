---
name: pbvex-realtime
description: Use or debug live queries in PBVex. Covers client.watch, loading and errors, reconnecting, sign-in changes, new deployments, proxies that hold back streams, the plain event stream for other languages, limits and tests.
---

# Live queries

Every public `query` can be watched. Nothing has to be published or invalidated: when a mutation changes data, the server runs the query again and sends the result if it is different.

```ts
const stop = client.watch(api.messages.list, { channel: 'general' }, {
  onUpdate: ({ data, error, isLoading }) => { /* the whole result, not a difference */ },
  onConnectionStateChange: (state) => { /* connecting, connected, reconnecting, disconnected */ },
});
```

React and Svelte do this in `useQuery`. [Client](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/client.md#live-queries) has the details.

- Keep the function that `watch` returns, and call it. `client.close()` ends all of them.
- The first result comes the same way. Don't ask for it separately.
- All live queries of a client share one connection, and those with the same arguments one subscription.
- After a lost connection the client tries again five times, and then reports an error. Give people a way to try again.
- When somebody signs in or out, the queries run again as the new account. After a new deployment they go on with the new code.
- A watched query runs often. Read through an index, and limit how much it gives.
- Check permissions inside the query. When a membership is deleted, the query runs again and refuses.

## If nothing arrives

1. Does it work directly at the server, without the proxy? Then the proxy collects the answer. It has to pass it on at once and allow long requests: [HTTPS](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md#https).
2. With several servers, does the proxy keep each client on one of them? [Several servers](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/databases.md#several-servers).
3. Does `error` in `onUpdate` say something? The query may fail or refuse.
4. Are there too many connections? [Limits](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/limits.md) has the numbers, also for one address without signing in.

## Without the client

Other languages read a stream of events: [Without the packages](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/client.md#without-the-packages). An `EventSource` in a browser can't send a token, and a browser opens only about six streams to one server. So use the client in pages.

## Tests

Test the result against a [real server](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/testing.md). For a component alone, give `new Client(url, { realtimeTransport })` an object with `watch`, `close` and `connectionState`, and check that it stops when the component goes away.
