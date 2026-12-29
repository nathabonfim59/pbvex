<script lang="ts">
  import { resolve } from '$app/paths';
  import Logo from '#lib/Logo.svelte';
  /** The part of the site that the page belongs to. */
  let { here }: { here?: 'docs' | 'reference' } = $props();
</script>

<a class="skip" href="#content">Skip to the content</a>
<header>
  <a class="brand" href={resolve('/')}><Logo />PBVex</a>
  <button class="search" type="button" data-search hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20" /></svg><span>Search</span><kbd aria-hidden="true">Ctrl K</kbd></button>
  <nav aria-label="Main">
    <a href={resolve('docs/')} aria-current={here === 'docs' ? 'true' : undefined}>Docs</a>
    <a class="wide" href={resolve('docs/reference/pbvex-server/')} aria-current={here === 'reference' ? 'true' : undefined}>Reference</a>
    <a class="wide" href="https://github.com/nathabonfim59/pbvex/releases">Releases</a>
  </nav>
  <div class="tools">
    <button type="button" data-look hidden aria-label="Change between light and dark"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 0 16Z" fill="currentColor" /><circle cx="12" cy="12" r="8" /></svg></button>
    <a href="https://github.com/nathabonfim59/pbvex" aria-label="PBVex on GitHub"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 1.5a10.5 10.5 0 0 0-3.3 20.46c.52.1.71-.22.71-.5v-1.78c-2.92.63-3.54-1.4-3.54-1.4-.47-1.22-1.16-1.54-1.16-1.54-.96-.65.07-.64.07-.64 1.05.07 1.6 1.09 1.6 1.09.94 1.6 2.45 1.14 3.05.87.1-.68.37-1.14.66-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.1-.26-.47-1.33.1-2.78 0 0 .89-.28 2.9 1.08a10 10 0 0 1 5.27 0c2-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.52.1 2.78.68.74 1.08 1.67 1.08 2.82 0 4.03-2.45 4.92-4.79 5.18.38.32.71.96.71 1.94v2.87c0 .28.19.6.72.5A10.5 10.5 0 0 0 12 1.5Z" /></svg></a>
  </div>
</header>

<style>
  header { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 0.5rem 1.6rem; height: var(--top); padding-inline: clamp(1.1rem, 2.4vw, 2rem); background: var(--page); border-bottom: 1px solid var(--line); }
  a { color: inherit; text-decoration: none; }
  .brand { display: inline-flex; gap: 0.6rem; align-items: center; font-weight: 700; font-size: 1.15rem; letter-spacing: -0.02em; }
  .brand :global(svg) { width: 1.65rem; }
  .search { display: inline-flex; align-items: center; gap: 0.55rem; height: 2.4rem; padding: 0 0.6rem 0 0.75rem; border-radius: 4px; background: var(--card); color: var(--soft); font-size: 0.9rem; font-weight: 500; }
  .search .icon { width: 1.05rem; height: 1.05rem; }
  .search:hover { background: var(--head); color: var(--text); }
  kbd { margin-left: 0.7rem; padding: 0.1rem 0.4rem; border-radius: 3px; background: var(--page); font: 500 0.76rem/1.5 var(--sans); }
  nav { display: flex; gap: 1.5rem; margin-left: auto; font-size: 0.95rem; font-weight: 500; color: var(--soft); }
  nav a { padding: 0.35rem 0; }
  nav a:hover { color: var(--accent); }
  nav a[aria-current] { color: var(--accent); box-shadow: 0 3px var(--accent); }
  .tools { display: flex; gap: 0.2rem; color: var(--soft); }
  .tools > * { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; border-radius: 4px; }
  .tools > :hover { background: var(--card); color: var(--text); }
  @media (max-width: 47rem) {
    header { gap: 0.6rem; }
    .wide, kbd { display: none; }
    .search span { position: absolute; clip-path: inset(50%); }
    .search { order: 2; width: 2.4rem; padding: 0; justify-content: center; background: none; }
    .search .icon { width: 1.25rem; height: 1.25rem; }
    nav { order: 1; }
    .tools { order: 3; }
  }
</style>
