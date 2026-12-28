<script lang="ts">
  import { resolve } from '$app/paths';
  import { pages, render } from '#lib/docs.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const p = $derived(pages[data.at]!);
  const next = $derived(pages[data.at + 1]);
  const { html, parts } = $derived(render(p, (slug) => resolve(`docs/${slug}/`)));
</script>

<svelte:head><title>{p.title} · PBVex</title><meta name="description" content="{p.title}, from the documentation of PBVex. {p.about}" /></svelte:head>

<article>
  <h1>{p.title}</h1>
  <p class="about">{p.about}</p>
  {#if parts.length > 2}<ul aria-label="On this page">{#each parts as part (part.id)}<li><a href="#{part.id}">{@html part.name}</a></li>{/each}</ul>{/if}
  <!-- Our own files, from docs/. -->
  {@html html}
</article>
{#if next}<p class="next">Next: <a href={resolve(`docs/${next.slug}/`)}>{next.title}</a></p>{/if}

<style>
  article { max-width: 46rem; }
  h1 { font-size: 2.2rem; }
  h1, article :global(:is(h2, h3, h4, h5, h6)), ul[aria-label] { overflow-wrap: anywhere; }
  article :global(h3) { font-size: 1.15rem; margin: 2rem 0 0.6rem; scroll-margin-top: 1rem; }
  article :global(:is(h4, h5, h6)) { font-size: 0.95rem; margin: 1.2rem 0 0.5rem; }
  article :global(hr) { border: 0; border-top: 1px solid var(--line); margin: 2rem 0; }
  .about { font-size: 1.12rem; color: var(--soft); margin: 0.5rem 0 1.4rem; }
  ul[aria-label] { list-style: none; padding: 0; margin: 0 0 2rem; display: flex; flex-wrap: wrap; gap: 0.2rem 1.3rem; font-size: 0.93rem; }
  article :global(h2) { font-size: 1.4rem; margin: 2.6rem 0 0.8rem; scroll-margin-top: 1rem; }
  article :global(p), article :global(figure), article :global(.table) { margin: 0 0 1.1rem; }
  article > :global(ul:not([aria-label])) { margin: 0 0 1.1rem; padding-left: 1.2rem; }
  article > :global(ul:not([aria-label]) li + li) { margin-top: 0.4rem; }
  article :global(figure) { border: 1px solid var(--line); min-width: 0; }
  article :global(figcaption) { font: 0.8rem var(--mono); color: var(--soft); background: var(--side); border-bottom: 1px solid var(--line); padding: 0.4rem 0.9rem; overflow-wrap: anywhere; }
  article :global(pre) { padding: 0.8rem 0.9rem; font-size: 0.82rem; }
  article :global(pre code) { font-size: 1em; overflow-wrap: normal; }
  article :global(:not(pre) > code) { background: var(--side); padding: 0.1em 0.3em; }
  article :global(.c) { color: light-dark(#66717f, #8a95a5); }
  article :global(.s) { color: light-dark(#1f7a4d, #7fcfa3); }
  article :global(.k) { color: light-dark(#234e96, #8fb5f2); }
  article :global(.table) { overflow-x: auto; }
  article :global(table) { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
  article :global(th), article :global(td) { text-align: left; vertical-align: top; padding: 0.5rem 0.9rem 0.5rem 0; border-bottom: 1px solid var(--line); min-width: 7rem; }
  article :global(td:last-child) { min-width: 13rem; }
  @media (max-width: 40rem) {
    /* One under the other, because the names of options are long. */
    article :global(thead) { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
    article :global(tbody), article :global(tr), article :global(td) { display: block; }
    article :global(tr) { border-bottom: 1px solid var(--line); padding: 0.6rem 0; }
    article :global(td) { border: 0; padding: 0.1rem 0; }
    article :global(td[data-column])::before { content: attr(data-column) ': '; color: var(--soft); }
  }
  .next { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--line); max-width: 46rem; }
</style>
