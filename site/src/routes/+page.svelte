<script lang="ts">
  import '../app.css';
  import { resolve } from '$app/paths';
  import Art from '#lib/Art.svelte';
  import Footer from '#lib/Footer.svelte';
  import Header from '#lib/Header.svelte';
  import Live from '#lib/Live.svelte';
  import Samples from '#lib/Samples.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const parts = [
    { art: 'transaction', title: 'All of it, or none', text: 'A mutation is one transaction. If it throws, nothing that it wrote is kept.', page: 'functions', link: 'How functions work' },
    { art: 'deploy', title: 'Code and schema go live together', text: 'A deployment is checked against the data that is there, then all of it becomes active at once. The one before stays, and one command goes back to it.', page: 'command-line', link: 'Deploy and go back' },
    { art: 'later', title: 'Work for later, on a queue that survives', text: 'Functions schedule others, after a delay or on a calendar. The queue is in the database, so a restart loses nothing.', page: 'scheduling', link: 'Schedule work' },
    { art: 'images', title: 'Files and images', text: 'Links that expire, and smaller versions of images. On the disk, or in an S3 bucket.', page: 'files', link: 'Store files' },
    { art: 'accounts', title: 'Accounts included', text: 'Sign-up, confirmed addresses and password resets. You decide who can join.', page: 'sign-in', link: 'Sign people in' },
    { art: 'database', title: 'One directory, or your Postgres', text: 'It starts with SQLite, and one directory to back up. When one machine isn’t enough, a command moves the app to Postgres, and several servers share it.', page: 'databases', link: 'Choose a database' },
  ] as const;
  const paths: [string, string, string][] = [
    ['Make your first app', 'From an empty directory to live messages.', 'getting-started'],
    ['Put it on a server', 'systemd, HTTPS, an administrator and the first deployment.', 'self-hosting'],
    ['Set permissions', 'Decide who may do what, with functions that you write.', 'permissions'],
    ['Receive webhooks', 'Endpoints for other services, with signatures checked.', 'webhooks'],
    ['Open the dashboard', 'Data, accounts, jobs and logs in one place.', 'dashboard'],
    ['Upgrade from 0.7', 'One command copies accounts, data and files.', 'upgrading'],
  ];
  const limits: [string, string][] = [
    ['With SQLite, one machine', 'An app has one server and one data directory, and no failover. Postgres is the way to more than one.'],
    ['Functions aren’t Node.js', 'They run in an engine inside the server, with web APIs, but without Node’s modules.'],
    ['It brings no certificates', 'Put it behind a proxy that does HTTPS. It listens on IPv4 only.'],
  ];
</script>

<svelte:head>
  <title>PBVex: a live TypeScript backend in one program</title>
  <meta name="description" content="Write tables and functions in TypeScript. When data changes, every open page has the new result. It all runs as one program on a machine of your own." />
</svelte:head>

<Header />
<main id="content" tabindex="-1">
  <section class="hero">
    <div class="wrap">
      <h1><span>Bring your framework.</span> <span>We handle the rest.</span></h1>
      <div class="intro">
        <div>
          <p class="lead">PBVex is the backend: a database, functions, accounts, files, and results that stay up to date on every open page. You write it in TypeScript, and it runs as one program on your own server.</p>
          <p class="go"><a class="first" href={resolve('docs/getting-started/')}>Make your first app</a><a href={resolve('docs/')}>Read the docs</a></p>
        </div>
        <div class="try">
          <div class="line"><code>npx pbvex dev</code><button type="button" data-copy="npx pbvex dev" hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v11H9ZM15 9V4H4v11h5" /></svg><span aria-live="polite">Copy</span></button></div>
          <p>Runs your app on a server on your machine, and updates it after each change.</p>
        </div>
      </div>
    </div>
    <Live />
  </section>

  <Samples code={data.code} />

  <section class="wrap cards" aria-label="What’s inside">
    {#each parts as p (p.art)}
      <article class={p.art}>
        <div><h2>{p.title}</h2><p>{p.text}</p><a href={resolve(`docs/${p.page}/`)}>{p.link}</a></div>
        <Art name={p.art} />
      </article>
    {/each}
  </section>

  <section class="wrap split">
    <h2>Where to go next</h2>
    <ul>{#each paths as [title, text, page] (page)}<li><a href={resolve(`docs/${page}/`)}><strong>{title}</strong><span>{text}</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></a></li>{/each}</ul>
  </section>

  <section class="wrap split last">
    <h2>Before you choose it</h2>
    <dl>{#each limits as [name, text] (name)}<div><dt>{name}</dt><dd>{text}</dd></div>{/each}</dl>
  </section>
</main>
<Footer />

<style>
  main { outline: none; }
  .hero { padding-block: clamp(2.6rem, 5vw, 4.5rem) clamp(1.8rem, 3vw, 2.6rem); background: var(--field); color: #fff; overflow-x: clip; }
  .hero :focus-visible { outline-color: #fff; }
  h1 span { display: block; }
  h1 { font-size: clamp(2.6rem, 6.6vw, 5.6rem); line-height: 0.99; letter-spacing: -0.043em; font-weight: 640; }
  .intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 25rem); gap: 2rem 4.5rem; align-items: start; margin-top: clamp(1.4rem, 2.6vw, 2.2rem); }
  .lead { max-width: 36em; font-size: clamp(1.05rem, 1.35vw, 1.18rem); line-height: 1.55; color: var(--field-soft); }
  .go { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 1.7rem; }
  .go a { display: grid; place-items: center; min-height: 3.1rem; padding: 0.4rem 1.6rem; font-weight: 600; letter-spacing: -0.008em; color: #fff; background: var(--field-bar); text-decoration: none; }
  .go a:hover { background: #3560ae; }
  .go .first { background: var(--bright); color: #0b1730; }
  .go .first:hover { background: #b3cfff; }
  .line { display: flex; justify-content: space-between; background: var(--field-deep); }
  .line code { padding: 0 0 0 1.2rem; font-size: 0.95rem; line-height: 3.3rem; }
  .line button { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0 1.1rem; font-size: 0.9rem; font-weight: 600; color: var(--bright); }
  .line button:hover { color: #fff; }
  .try p { margin-top: 0.75rem; font-size: 0.94rem; line-height: 1.5; color: var(--field-soft); }

  .cards { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 1rem; }
  article { grid-column: span 5; display: flex; flex-direction: column; justify-content: space-between; gap: 2rem; min-width: 0; padding: clamp(1.4rem, 2.6vw, 2.2rem); background: var(--card); }
  .deploy, .later, .database { grid-column: span 7; }
  article h2 { font-size: clamp(1.4rem, 2vw, 1.75rem); line-height: 1.15; letter-spacing: -0.026em; font-weight: 620; }
  article p { max-width: 38em; margin-top: 0.6rem; font-size: 1rem; line-height: 1.6; color: var(--soft); }
  article a { display: inline-block; margin-top: 0.75rem; font-size: 0.95rem; font-weight: 550; }

  .split { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 1.5rem 3rem; padding-top: clamp(4rem, 8vw, 7rem); }
  .last { padding-bottom: clamp(4.5rem, 9vw, 8rem); }
  ul { list-style: none; padding: 0; }
  li + li, dl > div + div { border-top: 1px solid var(--line); }
  li a { display: grid; grid-template-columns: minmax(0, 14.5rem) minmax(0, 1fr) auto; align-items: center; gap: 0.2rem 1.5rem; padding: 1.15rem 0; color: inherit; text-decoration: none; }
  li:first-child a { padding-top: 0.5rem; }
  li strong { font-size: 1.1rem; font-weight: 600; letter-spacing: -0.012em; }
  li span { color: var(--soft); line-height: 1.5; }
  li .icon { color: var(--accent); }
  li a:hover strong { color: var(--accent); }
  dl > div { display: grid; grid-template-columns: minmax(0, 14.5rem) minmax(0, 1fr); gap: 0.2rem 1.5rem; padding: 1.15rem 0; }
  dl > div:first-child { padding-top: 0.5rem; }
  dt { font-size: 1.1rem; font-weight: 600; line-height: 1.4; letter-spacing: -0.012em; }
  dd { color: var(--soft); }
  @media (max-width: 60rem) { .intro, .split { grid-template-columns: minmax(0, 1fr); } .try { max-width: 30rem; } article, .deploy, .later, .database { grid-column: 1 / -1; } }
  @media (max-width: 40rem) {
    .go a { padding-inline: 1.1rem; }
    li a { grid-template-columns: minmax(0, 1fr) auto; }
    li span { grid-row: 2; }
    li .icon { grid-area: 1 / 2 / 3; }
    dl > div { grid-template-columns: minmax(0, 1fr); }
  }
  @media (prefers-reduced-motion: no-preference) { li .icon { transition: translate 0.15s; } li a:hover .icon { translate: 4px; } }
</style>
