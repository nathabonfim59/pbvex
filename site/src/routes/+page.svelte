<script lang="ts">
  import '../app.css';
  import { resolve } from '$app/paths';
  import { mark } from '#lib/code.ts';
  import Live from '#lib/Live.svelte';
  import Samples from '#lib/Samples.svelte';

  const parts: [string, string][] = [
    ['Tables with a schema', 'Documents are checked against the types that you declare, and found through indexes. They live in SQLite, in one directory, or in Postgres.'],
    ['Queries, mutations, actions', 'Queries only read. A mutation is one transaction: all of it happens, or none. Actions may call other services.'],
    ['Work for later', 'Functions schedule others, after a delay or on a calendar. The queue is in the database, so it survives a restart.'],
    ['Files', 'Uploads and downloads through links that expire, smaller versions of images, on the disk or in an S3 bucket.'],
    ['Accounts', 'Sign-in with a password, a code by email, or both. Email confirmation and password reset. You choose who can sign up.'],
    ['HTTP endpoints', 'Functions that answer plain requests, for whatever doesn’t speak PBVex. They can check the signatures of webhooks.'],
    ['Components', 'Parts with tables and functions of their own that an app can mount, more than once if it wants.'],
    ['Deployments', 'New code and a new schema go live together, or not at all. The deployment before stays, and you can go back to it.'],
  ];
  const limits: [string, string][] = [
    ['With SQLite, one machine.', 'Then an app has one server with one data directory, and no failover. With Postgres, several servers can share one database.'],
    ['A fault costs what was running.', 'Functions run in processes of their own, so a fault there fails one call. A fault in the server itself starts it again at once, but the requests of that moment are lost.'],
    ['It brings no certificates.', 'Put it behind a proxy that does HTTPS. It listens on IPv4 only.'],
    ['Functions aren’t Node.js.', 'They run in an engine inside the server, with web APIs, but without Node’s modules.'],
  ];
  const run = `# Make an administrator. The password is read from the input.
pbvex superuser create you@example.com -

# Start the server. Everything it stores is in this directory.
pbvex serve --http 127.0.0.1:8090 --dir ./pb_data

# In your app: build, upload, activate.
npx pbvex deploy --url http://127.0.0.1:8090`;
</script>

<svelte:head>
  <title>PBVex: a TypeScript backend in one program</title>
  <meta name="description" content="Write tables and functions in TypeScript, call them with types from your pages, and run it all as one program on a machine of your own." />
</svelte:head>

<a class="skip" href="#content">Skip to the content</a>
<div class="ink top" id="top">
  <header class="wrap">
    <a class="brand" href="#top"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="3" fill="#fff" /><path d="M9 10h14M9 16h14M9 22h8" stroke="#1c4080" stroke-width="3" /></svg>PBVex</a>
    <nav aria-label="Main"><a href="#inside">What’s inside</a><a href="#run">Running it</a><a href="#before">Good to know</a><a href={resolve('docs/')}>Documentation</a></nav>
  </header>
</div>
<main id="content" tabindex="-1">
<div class="ink">
  <div class="wrap hero">
    <div class="pitch">
      <h1>Your backend, in TypeScript and one program.</h1>
      <p class="lead">Describe tables, write functions, and call them with types from your pages. PBVex keeps the data, runs the code and tells every open page when something changed. It runs on a machine of your own.</p>
      <p class="soon"><strong>Open source.</strong> The code is on <a href="https://github.com/nathabonfim59/pbvex">GitHub</a>, under the MIT license.</p>
    </div>
    <Samples />
  </div>
</div>

<section class="wrap two">
  <div class="text">
    <h2>Queries that stay true</h2>
    <p>A page doesn’t ask whether something is new. It subscribes to a query, and when a mutation changes what the query would return, the new result arrives by itself.</p>
    <p class="soft">There is no cache for you to clear and no event for you to send. Clients exist for plain TypeScript, Svelte and React.</p>
  </div>
  <div><Live /></div>
</section>

<section class="side" id="inside">
  <div class="wrap">
    <h2>What’s inside</h2>
    <dl>{#each parts as [name, text] (name)}<div><dt>{name}</dt><dd class="soft">{text}</dd></div>{/each}</dl>
  </div>
</section>

<section class="wrap two" id="run">
  <div class="text">
    <h2>One file to run, one directory to back up</h2>
    <p>The server is a single program. It needs no database beside it, no Node.js and no container. A dashboard for administrators is part of it.</p>
    <p class="soft">One command writes a backup of everything into a file while it runs. The same file moves an app to Postgres, and back.</p>
    <p class="soft">If you have the PBVex that is built on PocketBase, <code>pbvex import</code> copies its accounts, data and files.</p>
  </div>
  <figure><figcaption class="small soft">What it takes</figcaption><!-- svelte-ignore a11y_no_noninteractive_tabindex --><pre tabindex="0" role="group" aria-label="Commands">{@html mark(run)}</pre></figure>
</section>

<section class="wrap before" id="before">
  <h2>Good to know</h2>
  <dl>{#each limits as [name, text] (name)}<div><dt>{name}</dt><dd class="soft">{text}</dd></div>{/each}</dl>
</section>

</main>

<footer><div class="wrap"><p><strong>PBVex</strong></p><p class="soft small">Written in Blood. MIT license. Source: <a href="https://github.com/nathabonfim59/pbvex">github.com/nathabonfim59/pbvex</a>. Questions and bugs: <a href="https://github.com/nathabonfim59/pbvex/issues">issues on GitHub</a>.</p></div></footer>

<style>
  .ink { background: var(--ink); color: #fff; }
  main { outline: none; }
  .ink :focus-visible { outline-color: #fff; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.4rem 2rem; padding-block: 1.1rem; }
  .brand { display: inline-flex; gap: 0.6rem; align-items: center; color: inherit; text-decoration: none; font-weight: 700; font-size: 1.1rem; }
  .brand svg { width: 1.6rem; }
  nav { display: flex; flex-wrap: wrap; gap: 0.2rem 1.5rem; }
  nav a { color: var(--ink-soft); text-decoration: none; font-size: 0.93rem; padding: 0.3rem 0; }
  nav a:hover { color: #fff; text-decoration: underline; }
  .hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 2.5rem clamp(2rem, 5vw, 4.5rem); align-items: center; padding-block: clamp(2rem, 6vw, 5rem) clamp(3rem, 7vw, 6rem); }
  .pitch { display: grid; gap: 1.4rem; }
  .lead { font-size: 1.13rem; color: #e4ecfa; max-width: 34rem; }
  .soon a { color: inherit; text-decoration: underline; }
  .soon { border-left: 3px solid #fff; padding-left: 0.9rem; color: var(--ink-soft); }
  .soon strong { color: #fff; }
  section { padding-block: clamp(3rem, 8vw, 6rem); }
  .two { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: 2rem clamp(2rem, 5vw, 4.5rem); align-items: start; }
  .text { display: grid; gap: 1rem; }
  .side { background: var(--side); }
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr)); column-gap: clamp(2rem, 5vw, 4.5rem); margin-top: 1.8rem; }
  dl > div { border-top: 1px solid var(--line); padding: 1.1rem 0 1.3rem; }
  .side dl > div { border-color: light-dark(#cfd6e1, #333a45); }
  dt { font-weight: 640; }
  figure { margin: 0; border: 1px solid var(--line); min-width: 0; }
  figcaption { padding: 0.6rem 1.1rem; background: var(--side); border-bottom: 1px solid var(--line); }
  figure pre { padding: 1.1rem; font-size: 0.82rem; }
  figure pre :global(.c) { color: var(--soft); }
  .before { padding-top: 0; }
  footer { border-top: 1px solid var(--line); padding-block: 2rem 3rem; }
  footer .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem 2rem; }
  @media (max-width: 56rem) { .hero, .two { grid-template-columns: minmax(0, 1fr); } }
</style>
