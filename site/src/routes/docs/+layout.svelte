<script lang="ts">
  import '../../app.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { groups, pages } from '#lib/docs.ts';
  import Header from '#lib/Header.svelte';
  let { children } = $props();
  const here = $derived(pages[page.data.at]?.slug);
</script>

<Header here={here?.startsWith('reference/') ? 'reference' : 'docs'} />
<div class="body">
  <!-- On a phone, this opens over the page. -->
  <button class="open" type="button" popovertarget="all-pages"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" /></svg>All pages</button>
  <nav id="all-pages" popover aria-label="Documentation">
    <button class="shut" type="button" popovertarget="all-pages" popovertargetaction="hide">Close</button>
    {#each groups as g (g.name)}
      <p>{g.name}</p>
      {#each g.pages as p (p.slug)}<a href={resolve(`docs/${p.slug}/`)} aria-current={here === p.slug ? 'page' : undefined}>{p.title}</a>{/each}
    {/each}
  </nav>
  <main id="content" tabindex="-1">{@render children()}</main>
</div>

<style>
  .body { display: grid; grid-template-columns: 16.5rem minmax(0, 1fr); align-items: start; max-width: 90rem; margin-inline: auto; }
  nav { position: sticky; inset: var(--top) auto auto; width: auto; height: auto; max-height: calc(100dvh - var(--top)); margin: 0; padding: 1.8rem 1.2rem 3rem clamp(1.1rem, 2.4vw, 2rem); border: 0; color: inherit; background: none; display: grid; align-content: start; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
  nav p { margin: 1.5rem 0 0.35rem; font-size: 0.88rem; font-weight: 650; }
  nav .shut + p { margin-top: 0; }
  nav a { padding: 0.32rem 0.8rem; margin-left: -0.8rem; font-size: 0.9rem; line-height: 1.4; color: var(--soft); text-decoration: none; }
  nav a:hover { color: var(--accent); }
  nav a[aria-current] { color: var(--accent); font-weight: 600; background: var(--head); box-shadow: inset 4px 0 var(--accent); }
  nav a:focus-visible { outline-offset: -2px; }
  main { min-width: 0; padding: 2.6rem clamp(1.1rem, 4vw, 3.5rem) 5rem; outline: none; }
  .open, .shut { display: none; }
  @media (max-width: 60rem) {
    .body { grid-template-columns: minmax(0, 1fr); }
    .open { position: sticky; top: var(--top); z-index: 4; display: flex; align-items: center; gap: 0.6rem; min-height: 2.9rem; padding: 0 1.1rem; font-size: 0.92rem; font-weight: 600; background: var(--page); border-bottom: 1px solid var(--line); }
    .open:focus-visible { outline-offset: -3px; }
    nav:not(:popover-open) { display: none; }
    nav { position: fixed; inset: 0 auto 0 0; width: min(20rem, 88vw); max-height: none; height: 100dvh; padding-left: 1.6rem; background: var(--page); box-shadow: 0 0 0 1px var(--line); }
    .shut { display: block; justify-self: end; min-height: 2.2rem; margin-bottom: -2.2rem; font-size: 0.92rem; font-weight: 600; color: var(--accent); }
    nav::backdrop { background: #060a13a6; }
    nav a { padding-block: 0.5rem; }
    main { padding-top: 1.8rem; }
  }
</style>
