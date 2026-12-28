# React

Hooks that keep a component up to date.

They work with React 18 and 19.

```sh
npm install @pbvex/react @pbvex/client react react-dom
```

`PBVexProvider` gives the client to everything inside. `useQuery` is `undefined` while it loads, and then always has the present result:

```tsx src/main.tsx
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Client } from '@pbvex/client';
import { PBVexProvider, useMutation, useQuery } from '@pbvex/react';
import { api } from '#pbvex/_generated/api';

const client = new Client(import.meta.env.VITE_PBVEX_URL ?? location.origin);

function Chat() {
  const [body, setBody] = useState('');
  const messages = useQuery(api.messages.list, { channel: 'react' });
  const send = useMutation(api.messages.send);

  if (messages === undefined) return <p>Loading…</p>;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await send({ channel: 'react', body }); setBody(''); }}>
      <ul>{messages.map((message, i) => <li key={i}>{message}</li>)}</ul>
      <input aria-label="Message" value={body} onChange={(e) => setBody(e.target.value)} />
      <button>Send</button>
    </form>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><PBVexProvider client={client}><Chat /></PBVexProvider></StrictMode>,
);
```

If you have no app with React yet, these files and [Vite](https://vite.dev) are enough to try it:

```html index.html
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Chat</title></head>
  <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
```

```ts vite.config.ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [react()] });
```

```sh
npm install --save-dev vite @vitejs/plugin-react @types/react @types/react-dom
```

While you work on it, Vite serves the page and `pbvex dev` the functions, each in a terminal:

```sh vite
VITE_PBVEX_URL=http://127.0.0.1:8090 npx vite
```

For the real server, build it into the directory that PBVex serves pages from. Then one server has both, at one address:

```sh
npx vite build --outDir pb_public
```

## The hooks

| Hook | Gives |
| --- | --- |
| `useQuery(ref, args)` | the result, or `undefined` while it loads. It throws errors, for an error boundary to catch |
| `useQueryResult(ref, args)` | `{ data, error, isLoading }`, and throws nothing |
| `useMutation(ref)`, `useAction(ref)` | a function that calls it and gives a promise |
| `usePBVexClient()` | the client, for example to sign in |

To wait with a query until you know its arguments, give `'skip'` instead of them:

```tsx example
const notes = useQuery(api.notes.of, account ? { account } : 'skip');
```

Components that ask for the same thing share one live query.
