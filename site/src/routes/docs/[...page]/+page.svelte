<script lang="ts">
  import { resolve } from '$app/paths';
  import { groups, pages } from '#lib/docs.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const p = $derived(pages[data.at]!);
  const group = $derived(groups.find((g) => g.pages.includes(p))!);
  const [before, next] = $derived([pages[data.at - 1], pages[data.at + 1]]);
</script>

<svelte:head><title>{p.title} · PBVex</title><meta name="description" content="{p.title}, from the documentation of PBVex. {p.about}" /></svelte:head>

<div class={{ page: true, plain: data.parts.length < 2 }}>
  <article class={{ made: group.name === 'Reference' }}>
    <p class="group">{group.name}</p>
    <h1>{p.title}</h1>
    <p class="about">{p.about}</p>
    <!-- Our own files, from docs/. -->
    {@html data.html}
    <nav class="turn" aria-label="Previous and next page">
      {#if before}<a href={resolve(`docs/${before.slug}/`)}><small>Previous</small>{before.title}</a>{/if}
      {#if next}<a class="next" href={resolve(`docs/${next.slug}/`)}><small>Next</small>{next.title}</a>{/if}
    </nav>
  </article>
  {#if data.parts.length > 1}
    <aside aria-label="On this page" data-outline><p>On this page</p><ul>{#each data.parts as part (part.id)}<li><a href="#{part.id}">{@html part.name}</a></li>{/each}</ul></aside>
  {/if}
</div>

<style>
  .page { display: grid; grid-template-columns: minmax(0, 46rem) minmax(0, 14rem); justify-content: space-between; gap: 0 3.5rem; }
  .group { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.7rem; font-size: 0.93rem; font-weight: 600; color: var(--accent); }
  .group::before { content: ''; width: 1.1rem; height: 0.95rem; background: linear-gradient(currentColor 0 0) 0 0 / 100% 3px, linear-gradient(currentColor 0 0) 0 50% / 100% 3px, linear-gradient(currentColor 0 0) 0 100% / 57% 3px; background-repeat: no-repeat; }
  h1, article :global(:is(h2, h3, h4, h5, h6)) { overflow-wrap: anywhere; }
  .about { margin: 1rem 0 1.8rem; font-size: 1.14rem; line-height: 1.6; color: var(--soft); }
  /* A part begins with a row of a table: the first cell has the color, and the others are quiet. */
  article :global(h2) { margin: 2.8rem 0 1rem; padding-top: 1.9rem; font-size: 1.7rem; line-height: 1.2; letter-spacing: -0.026em; background: linear-gradient(90deg, var(--accent) 6rem, #0000 6rem calc(6rem + 4px), var(--bar) 0 17rem, #0000 17rem calc(17rem + 4px), var(--bar) 0 23rem, #0000 23rem calc(23rem + 4px), var(--bar) 0) top / 100% 8px no-repeat; }
  article :global(h3) { margin: 2.2rem 0 0.6rem; font-size: 1.24rem; line-height: 1.3; letter-spacing: -0.016em; }
  article :global(:is(h4, h5, h6)) { margin: 1.5rem 0 0.5rem; font-size: 1rem; font-weight: 630; }
  article :global(:is(h2, h3, h4) > code) { font-size: 0.9em; letter-spacing: -0.03em; background: none; padding: 0; }
  /* The reference is made from the code: a name, then small labels for its parts. */
  .made :global(h3) { margin-top: 2.6rem; font: 600 1.2rem/1.3 var(--mono); letter-spacing: -0.03em; }
  .made :global(h4) { margin-top: 1.7rem; font-size: 1.02rem; }
  .made :global(h5) { font: 600 0.92rem var(--mono); }
  .made :global(h6) { margin: 1.1rem 0 0.4rem; font-size: 0.86rem; color: var(--soft); }
  article :global(hr) { border: 0; border-top: 1px solid var(--line); margin: 2.2rem 0; }
  article > :global(p), article :global(figure), article :global(.table) { margin: 0 0 1.25rem; }
  article > :global(:is(ul, ol)) { margin: 0 0 1.25rem; padding-left: 1.25rem; }
  article > :global(:is(ul, ol) li + li) { margin-top: 0.4rem; }
  article > :global(ul li::marker) { color: var(--soft); }
  article > :global(:is(p, ul, ol) a) { text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); }
  article > :global(:is(p, ul, ol) a:hover) { text-decoration-color: currentColor; }
  article :global(:not(pre) > code) { padding: 0.14em 0.38em; border-radius: 3px; background: var(--head); }
  article :global(a > code) { color: inherit; }
  /* Code: what it is and Copy in one bar, then the code in a second. */
  article :global(figure) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
  article :global(figcaption) { display: flex; justify-content: space-between; align-items: stretch; min-height: 2rem; padding-left: 1.15rem; font-size: 0.82rem; font-weight: 600; line-height: 2rem; color: var(--on-head); background: var(--head); }
  article :global(figcaption > code) { padding: 0; font-size: 1em; font-weight: 550; background: none; }
  article :global(figcaption button) { padding: 0 1.15rem; color: var(--accent); }
  article :global(figcaption button:hover) { text-decoration: underline; text-underline-offset: 3px; }
  article :global(:is(figcaption button, pre):focus-visible) { outline-offset: -3px; }
  article :global(pre) { padding: 1.05rem 1.15rem; font-size: 0.86rem; background: var(--card); }
  article :global(pre code) { font-size: 1em; overflow-wrap: normal; }
  article :global(.table) { overflow-x: auto; }
  article :global(table) { border-collapse: collapse; width: 100%; font-size: 0.94rem; line-height: 1.55; }
  article :global(th), article :global(td) { text-align: left; vertical-align: top; padding: 0.7rem 1rem; min-width: 7rem; }
  article :global(th) { padding-block: 0.4rem; font-size: 0.86rem; font-weight: 640; color: var(--on-head); background: var(--head); }
  article:not(.made) :global(td > code:only-child) { white-space: nowrap; }
  article :global(tbody tr + tr) { border-top: 1px solid var(--line); }
  article :global(td:last-child) { min-width: 13rem; }
  .turn { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 4rem; }
  .turn a { padding: 0.9rem 1.15rem 1rem; font-weight: 600; line-height: 1.4; color: inherit; background: var(--card); text-decoration: none; overflow-wrap: anywhere; }
  .turn a:hover { background: var(--head); color: var(--accent); }
  .turn small { display: block; font-size: 0.86rem; font-weight: 450; color: var(--soft); }
  .next { grid-column: 2; text-align: right; }
  aside { position: sticky; top: calc(var(--top) + 2.6rem); align-self: start; max-height: calc(100dvh - var(--top) - 4rem); overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--line) transparent; font-size: 0.86rem; line-height: 1.4; }
  aside p { font-weight: 650; margin-bottom: 0.4rem; }
  aside ul { list-style: none; padding: 0; }
  aside a { display: block; padding: 0.3rem 0 0.3rem 0.8rem; border-left: 3px solid var(--line); color: var(--soft); text-decoration: none; overflow-wrap: anywhere; }
  aside a:hover { color: var(--accent); }
  aside a:global([aria-current]) { color: var(--accent); border-color: var(--accent); }
  aside a:focus-visible { outline-offset: -2px; }
  @media (max-width: 80rem) {
    .page { grid-template-columns: minmax(0, 46rem); }
    aside { display: none; }
  }
  @media (max-width: 40rem) {
    /* One under the other, because the names of options are long. */
    article :global(thead) { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
    article :global(tbody), article :global(tr), article :global(td) { display: block; }
    article :global(tr) { padding: 0.8rem 0; }
    article :global(td) { padding: 0.12rem 0; }
    article :global(td[data-column])::before { content: attr(data-column) ': '; color: var(--soft); }
  }
</style>
