<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import { refresh, session, signOut } from '#lib/api.svelte.ts';
  import { every } from '#lib/load.svelte.ts';
  import Dialogs from '#lib/Dialogs.svelte';
  import SignIn from '#lib/SignIn.svelte';

  let { children } = $props();
  const sections: [string, string][] = [
    ['/', 'Overview'], ['/data', 'Data'], ['/functions', 'Functions'], ['/logs', 'Logs'], ['/jobs', 'Jobs'],
    ['/files', 'Files'], ['/accounts', 'Accounts'], ['/deployments', 'Deployments'], ['/settings', 'Settings'],
  ];
  // Links in emails lead here, and whoever opens them has no administrator's account.
  const open = $derived(page.route.id?.startsWith('/auth/'));
  const at = $derived(page.route.id ?? '');
  $effect(() => { if (session.token) void refresh(); });
  // On a phone the sections scroll sideways.
  let nav = $state<HTMLElement>();
  $effect(() => { if (at) nav?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  every(600_000, () => { if (session.token) void refresh(); });
</script>

{#if open}{#key page.url.hash}{@render children()}{/key}
{:else if !session.token}<SignIn />
{:else}
  <div class="shell">
    <a class="skip" href="#content" onclick={(e) => { e.preventDefault(); document.getElementById('content')?.focus(); }}>Skip to the content</a>
    <header>
      <a class="brand" href="#/">PBVex</a>
      <nav aria-label="Main" bind:this={nav}>
        {#each sections as [path, name] (path)}
          <a href="#{path}" aria-current={at === path || (path !== '/' && at.startsWith(`${path}/`)) ? 'page' : undefined}>{name}</a>
        {/each}
      </nav>
      <div class="me"><span class="soft small" title={session.email}>{session.email}</span><button class="plain small" onclick={() => signOut()}>Sign out</button></div>
    </header>
    <main id="content" tabindex="-1">
      {#key session.id}{@render children()}{/key}
    </main>
  </div>
{/if}
<Dialogs />

<style>
  .shell { display: grid; grid-template-columns: 11.5rem minmax(0, 1fr); min-height: 100dvh; }
  header { background: var(--side); border-right: 1px solid var(--line); padding: 1rem 0; display: flex; flex-direction: column; gap: 0.9rem; position: sticky; top: 0; height: 100dvh; }
  .brand { color: var(--accent); font-weight: 680; text-decoration: none; padding: 0 1.1rem; font-size: 1.05rem; }
  nav { display: grid; }
  nav a { color: var(--soft); text-decoration: none; padding: 0.34rem 1.1rem; border-left: 3px solid transparent; padding-left: calc(1.1rem - 3px); }
  nav a:hover { color: var(--text); }
  nav a[aria-current] { color: var(--text); font-weight: 570; border-color: var(--accent); background: var(--tint); }
  nav a:focus-visible { outline-offset: -2px; }
  .me { margin-top: auto; padding: 0 1.1rem; display: grid; justify-items: start; }
  .me span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .me button { padding-inline: 0; }
  main { padding: 1.3rem clamp(1rem, 2.5vw, 2rem) 4rem; outline: none; min-width: 0; }
  .skip { position: absolute; left: -99rem; z-index: 40; background: var(--page); padding: 0.5rem 0.9rem; }
  .skip:focus { left: 0.5rem; top: 0.5rem; }
  @media (max-width: 52rem) {
    .shell { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
    header { height: auto; border-right: 0; border-bottom: 1px solid var(--line); padding: 0.5rem 0 0; display: grid; grid-template-columns: 1fr auto; gap: 0.2rem 1rem; align-items: center; z-index: 10; }
    .brand { padding-inline: 1rem; }
    .me { grid-area: 1 / 2; margin: 0; padding: 0 1rem; }
    .me span { display: none; }
    nav { grid-column: 1 / -1; display: flex; overflow-x: auto; scrollbar-width: none; padding-inline: 0.4rem; }
    nav a { padding: 0.45rem 0.6rem; border-left: 0; border-bottom: 3px solid transparent; white-space: nowrap; }
    nav a[aria-current] { background: none; }
  }
</style>
