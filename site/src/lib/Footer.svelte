<script lang="ts">
  import { resolve } from '$app/paths';
  import Logo from '#lib/Logo.svelte';
</script>

<footer><div class="wrap">
  <a class="brand" href={resolve('/')}><Logo />PBVex</a>
  <p>Open source, under the MIT license. Written in Blood.</p>
  <nav aria-label="Footer"><a href={resolve('docs/')}>Docs</a><a href="https://github.com/nathabonfim59/pbvex">Source</a><a href="https://github.com/nathabonfim59/pbvex/releases">Releases</a><a href="https://github.com/nathabonfim59/pbvex/issues">Questions and bugs</a></nav>
</div></footer>

<style>
  footer { background: var(--field); color: var(--field-soft); padding-block: 2.6rem; font-size: 0.94rem; }
  .wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 2.2rem; }
  a { color: #fff; text-decoration: none; }
  a:hover { color: var(--bright); }
  a:focus-visible { outline-color: var(--bright); }
  .brand { display: inline-flex; gap: 0.6rem; align-items: center; font-weight: 700; font-size: 1.15rem; letter-spacing: -0.02em; }
  .brand :global(svg) { width: 1.65rem; }
  /* On the field, the blue of the logo would be lost. */
  .brand :global(rect) { fill: #fff; }
  .brand :global(path) { stroke: var(--field); }
  nav { display: flex; flex-wrap: wrap; gap: 0.3rem 1.6rem; margin-left: auto; }
  nav a { padding: 0.3rem 0; }
  @media (max-width: 47rem) { nav { margin-left: 0; } }
</style>
