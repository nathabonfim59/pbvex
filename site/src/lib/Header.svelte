<script lang="ts">
  import { resolve } from '$app/paths';
  /** `here` says that this is the first page of the documentation. */
  let { here = false }: { here?: boolean } = $props();
</script>

<a class="skip" href="#content">Skip to the content</a>
<header><div class="wrap"><a class="brand" href={resolve('/')}><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="3" fill="#fff" /><path d="M9 10h14M9 16h14M9 22h8" stroke="#1c4080" stroke-width="3" /></svg>PBVex</a><a class="all" href={resolve('docs/')} aria-current={here ? 'page' : undefined}>Documentation</a></div></header>

<style>
  header { background: var(--ink); color: #fff; }
  .wrap { display: flex; gap: 1.6rem; align-items: center; padding-block: 0.8rem; }
  a { color: #fff; }
  header :focus-visible { outline-color: #fff; }
  .brand { display: inline-flex; gap: 0.6rem; align-items: center; text-decoration: none; font-weight: 700; font-size: 1.1rem; }
  .brand svg { width: 1.6rem; }
  .all { font-size: 0.93rem; text-decoration: none; color: var(--ink-soft); }
  .all:hover { text-decoration: underline; }
</style>
