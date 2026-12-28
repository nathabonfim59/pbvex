<script lang="ts">
  import { resolve } from '$app/paths';
  import { groups } from '#lib/docs.ts';
</script>

<svelte:head>
  <title>Documentation of PBVex</title>
  <meta name="description" content="How to write an app for PBVex in TypeScript, and how to run the server on a machine of your own." />
</svelte:head>

<h1>Documentation</h1>
<p class="soft">For version 1.2, which isn’t out yet. The commands here have been run with it.</p>
{#each groups as g (g.name)}
  <h2>{g.name}</h2>
  <dl>{#each g.pages as p (p.slug)}<div><dt><a href={resolve(`docs/${p.slug}/`)}>{p.title}</a></dt><dd>{p.about}</dd></div>{/each}</dl>
{/each}

<style>
  h1 { font-size: 2.2rem; margin-bottom: 0.8rem; }
  h2 { font-size: 1.15rem; margin: 2.2rem 0 0.7rem; }
  dl { max-width: 44rem; }
  dl > div { border-top: 1px solid var(--line); padding: 0.8rem 0; display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 0 1.5rem; }
  @media (max-width: 40rem) { dl > div { grid-template-columns: minmax(0, 1fr); } }
  dt { font-weight: 620; }
</style>
