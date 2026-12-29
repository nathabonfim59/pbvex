<script lang="ts">
  import '../../app.css';
  import { resolve } from '$app/paths';
  import Footer from '#lib/Footer.svelte';
  import Header from '#lib/Header.svelte';
</script>

<svelte:head>
  <title>Page not found · PBVex</title>
  <meta name="description" content="There is no page at this address of the PBVex site." />
  <meta name="robots" content="noindex" />
</svelte:head>

<Header />
<main class="wrap" id="content" tabindex="-1">
  <h1>There is no page here</h1>
  <p>The address may have a typing error, or the page has moved.</p>
  <p><a href={resolve('docs/')}>All pages of the documentation</a></p>
</main>
<Footer />

<style>
  main { padding-block: clamp(4rem, 12vw, 9rem); display: grid; gap: 1rem; outline: none; min-height: calc(100dvh - 12rem); align-content: center; }
  p { color: var(--soft); }
</style>
