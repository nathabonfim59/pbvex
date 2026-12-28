---
name: pbvex-svelte
description: Use PBVex in Svelte 5 and SvelteKit with @pbvex/svelte. Covers setClient, getClient, useQuery with changing arguments, useMutation, useAction, skip, server rendering and tests.
---

# PBVex in Svelte 5

[Svelte](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/svelte.md) has a complete example for SvelteKit.

```svelte
<script lang="ts">
  import { useMutation, useQuery } from '@pbvex/svelte';
  import { api } from '#pbvex/_generated/api';

  let { channel } = $props();
  const messages = useQuery(api.messages.list, () => ({ channel }));
  const send = useMutation(api.messages.send);
</script>

{#if messages.error}<p>{messages.error.message}</p>
{:else if messages.isLoading}<p>Loading…</p>
{:else}<ul>{#each messages.data ?? [] as message}<li>{message}</li>{/each}</ul>{/if}
```

Call `setClient(new Client(…))` once, in the layout.

- **Give arguments as a function** if they can change: `() => ({ channel })`. A plain object keeps its first values.
- **Read `data`, `error` and `isLoading` from the object.** `const { data } = useQuery(…)` keeps only the first value. It isn't a store either, so no `$messages`.
- To wait, return `'skip'` instead of arguments.
- Call `useQuery`, `setClient` and `getClient` while a component starts, not in a handler or after an `await`.
- Queries end with their component. After a mutation there is nothing to refresh, so no `invalidateAll`.
- On the server `isLoading` is `true`, and queries start in the browser. For calls in `load` on the server or in hooks, make a new client for each request: skill `pbvex-auth`.

Import `api` from `#pbvex/_generated/api`, with the `#`. Functions check permissions, not the page.
