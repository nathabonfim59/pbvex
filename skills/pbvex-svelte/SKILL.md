---
name: pbvex-svelte
description: Use PBVex in Svelte 5 and SvelteKit with @pbvex/svelte. Covers SvelteKit 2 and 3, a static site served by PBVex, setClient, getClient, useQuery with changing arguments, useMutation, useAction, skip, server rendering and tests.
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

For the type of a result, take `FunctionReturnType<typeof api.messages.list>` from `pbvex/server`. `@pbvex/client` doesn't have it.

## SvelteKit 3

Look at the version of `@sveltejs/kit` first. In 3, much of what you remember is gone:

- There is no `svelte.config.js`. The options go into `sveltekit({ … })` in `vite.config.ts`.
- There is no `$lib`. Name it in `package.json`, next to what `pbvex init` wrote, and import with the extension:

  ```json
  "imports": { "#lib/*": "./src/lib/*", "#pbvex/*": "./pbvex/*.ts" }
  ```

- `dev` and `browser` come from `$app/env`, and `tsconfig.json` extends `$app/tsconfig`.
- With TypeScript 7, `.svelte` files need `@sveltejs/ts-content-mapper` under `contentMappers` in `tsconfig.json`.

## Pages from the PBVex server

One program can serve the pages and the data. Build with `@sveltejs/adapter-static`, start with `--publicDir build --appUrl https://app.example.com`, and make the client with `location.origin`.

- Prerender with `export const prerender = true` and `trailingSlash = 'always'`. The server finds `/faq/` in `faq/index.html`.
- For one page per document, use `/room/?id=…` instead of `/room/[id]`, and `ssr = false` there. Then each page has its own HTML. Otherwise every unknown address gets the root's `index.html`, so that has to be the `fallback` of the adapter, and the first page can't be prerendered.
- The server doesn't compress. Do that in the proxy.
- Links for uploads start with `--appUrl`. If that isn't exactly the address in the browser (`localhost` isn't `127.0.0.1`), the upload is a request to another origin: see the skill `pbvex-storage`.
