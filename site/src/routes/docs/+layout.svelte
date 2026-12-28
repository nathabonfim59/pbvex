<script lang="ts">
  import '../../app.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { groups, pages } from '#lib/docs.ts';
  import Header from '#lib/Header.svelte';
  let { children } = $props();
  const here = $derived(pages[page.data.at]?.slug);
</script>

<Header here={!here} />
<div class="wrap body">
  <nav aria-label="Documentation">
    {#each groups as g (g.name)}
      <p>{g.name}</p>
      {#each g.pages as p (p.slug)}<a href={resolve(`docs/${p.slug}/`)} aria-current={here === p.slug ? 'page' : undefined}>{p.title}</a>{/each}
    {/each}
  </nav>
  <main id="content" tabindex="-1">{@render children()}</main>
</div>

<style>
  .body { display: grid; grid-template-columns: 12rem minmax(0, 1fr); gap: 0 clamp(2rem, 5vw, 4rem); align-items: start; }
  nav { position: sticky; top: 0; padding-block: 2.2rem; display: grid; max-height: 100dvh; overflow-y: auto; }
  nav p { font-size: 0.8rem; font-weight: 640; margin: 1.3rem 0 0.35rem; }
  nav p:first-child { margin-top: 0; }
  nav a { color: var(--soft); text-decoration: none; font-size: 0.95rem; padding: 0.28rem 0 0.28rem 0.8rem; border-left: 3px solid var(--line); }
  nav a:hover { color: var(--text); }
  nav a[aria-current] { color: var(--text); font-weight: 620; border-color: var(--accent); }
  main { padding-block: 2.2rem 5rem; min-width: 0; outline: none; }
  @media (max-width: 52rem) {
    .body { grid-template-columns: minmax(0, 1fr); }
    /* The first page of the documentation, which the header leads to, has the same list. */
    nav { display: none; }
    main { padding-top: 1.6rem; }
  }
</style>
