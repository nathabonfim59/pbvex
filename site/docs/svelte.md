# Svelte

Queries as state, for Svelte 5 and SvelteKit.

In the directory of a SvelteKit app:

```sh
npm install --save-dev pbvex
npm install @pbvex/svelte @pbvex/client
npx pbvex init
```

Make the client once, in the layout:

```svelte src/routes/+layout.svelte
<script lang="ts">
  import { Client } from '@pbvex/client';
  import { setClient } from '@pbvex/svelte';

  let { children } = $props();
  setClient(new Client('http://127.0.0.1:8090'));
</script>

{@render children()}
```

Any component below can use it. Give the arguments as a function, and the query changes when they do:

```svelte src/routes/+page.svelte
<script lang="ts">
  import { useMutation, useQuery } from '@pbvex/svelte';
  import { api } from '#pbvex/_generated/api';

  let channel = $state('general');
  let body = $state('');
  const messages = useQuery(api.messages.list, () => ({ channel }));
  const send = useMutation(api.messages.send);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    await send({ channel, body });
    body = '';
  }
</script>

<select aria-label="Channel" bind:value={channel}>
  <option>general</option>
  <option>random</option>
</select>

{#if messages.error}
  <p>{messages.error.message}</p>
{:else if messages.isLoading}
  <p>Loading…</p>
{:else}
  <ul>{#each messages.data ?? [] as message}<li>{message}</li>{/each}</ul>
{/if}

<form onsubmit={submit}>
  <input aria-label="Message" bind:value={body} />
  <button>Send</button>
</form>
```

This uses the functions from [Getting started](getting-started.md). Start `npx pbvex dev` and `npx vite dev`, each in a terminal.

| Function | Gives |
| --- | --- |
| `useQuery(ref, args)` | an object with `data`, `error` and `isLoading` that stays up to date. Read them from it: `const { data } = …` would only have the first value |
| `useMutation(ref)`, `useAction(ref)` | a function that calls it and gives a promise |
| `setClient(client)`, `getClient()` | set and get the client. Call them while a component starts |

To wait with a query, return `'skip'` instead of arguments.

Queries run in the browser only. When SvelteKit renders a page on the server, `isLoading` is `true` there.
