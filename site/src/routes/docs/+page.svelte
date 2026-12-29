<script lang="ts">
  import { resolve } from '$app/paths';
  import { groups } from '#lib/docs.ts';
</script>

<svelte:head>
  <title>Documentation of PBVex</title>
  <meta name="description" content="How to write an app for PBVex in TypeScript, and how to run the server on a machine of your own." />
</svelte:head>

<h1>Documentation</h1>
<p class="about">How to write an app for PBVex 2, and how to run it. The commands in the guides have been run with it.</p>
{#each groups as g (g.name)}
  <section>
    <h2>{g.name}</h2>
    <ul>{#each g.pages as p (p.slug)}<li><a href={resolve(`docs/${p.slug}/`)}><strong>{p.title}</strong><span>{p.about}</span></a></li>{/each}</ul>
  </section>
{/each}

<style>
  .about { margin-top: 1.1rem; max-width: 40rem; font-size: 1.14rem; color: var(--soft); }
  section { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 0.8rem 2rem; margin-top: 2.6rem; padding-top: 2rem; background: linear-gradient(90deg, var(--accent) 6rem, #0000 6rem calc(6rem + 4px), var(--bar) 0) top / 100% 8px no-repeat; max-width: 64rem; }
  h2 { font-size: 1.25rem; line-height: 1.4; letter-spacing: -0.018em; }
  ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr)); gap: 4px; }
  li { display: grid; }
  li:only-child { grid-column: 1 / -1; }
  li a { display: grid; align-content: start; gap: 0.15rem; padding: 0.9rem 1.1rem 1rem; background: var(--card); color: inherit; text-decoration: none; }
  li a:hover { background: var(--head); }
  li a:hover strong { color: var(--accent); }
  li strong { font-weight: 600; overflow-wrap: anywhere; }
  li span { font-size: 0.93rem; line-height: 1.5; color: var(--soft); }
  @media (max-width: 52rem) { section { grid-template-columns: minmax(0, 1fr); } }
</style>
