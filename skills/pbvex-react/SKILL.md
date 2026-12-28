---
name: pbvex-react
description: Use PBVex in React 18 or 19 with @pbvex/react. Covers PBVexProvider, useQuery, useQueryResult, useMutation, useAction, waiting for arguments, errors, sign-in and tests.
---

# PBVex in React

[React](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/react.md) has a complete example, also with Vite.

```tsx
const client = new Client(import.meta.env.VITE_PBVEX_URL ?? location.origin);

function Messages({ channel }: { channel: string }) {
  const messages = useQuery(api.messages.list, { channel });
  if (messages === undefined) return <p>Loading…</p>;
  return <ul>{messages.map((message, i) => <li key={i}>{message}</li>)}</ul>;
}
```

Make the client once, outside of components, and put `<PBVexProvider client={client}>` around the app.

- `useQuery` gives `undefined` while it loads, and then always the present result. `null` is a result.
- It throws errors, for an error boundary. Use `useQueryResult` for `{ data, error, isLoading }` instead.
- To wait for arguments, pass `'skip'` instead of them. Don't call the hook in a condition.
- Objects as arguments need no `useMemo`: the hook compares their content.
- `useMutation` and `useAction` give a function that returns a promise. Handle its errors. There is nothing to refresh afterwards: queries that changed update by themselves.
- Don't copy results into `useState` or another cache, and don't fetch in `useEffect`.
- `usePBVexClient()` gives the client, for example to sign in: skill `pbvex-auth`.
- Rendering on a server gives the state while loading. The queries start in the browser.
- The provider doesn't close the client. Do that where you made it, such as in a test.

Import `api` from `#pbvex/_generated/api`, with the `#`. Hiding a button is no permission: functions check that.
