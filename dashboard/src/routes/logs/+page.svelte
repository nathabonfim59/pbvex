<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { asked, link } from '#lib/ui.svelte.ts';
  import Entries from './Entries.svelte';
  import Runs from './Runs.svelte';

  const q = $derived(asked(page.url));
  const given = $derived({ level: q.get('level') ?? '', function: q.get('function') ?? '', requestId: q.get('requestId') ?? '', search: q.get('search') ?? '' });
  const runs = $derived(q.get('show') === 'runs');
  const outcome = $derived(q.get('outcome') ?? '');
  const go = (more: Record<string, string>) => goto(link('/logs', { ...given, show: runs ? 'runs' : '', outcome, ...more }), { reset: false, replace: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const search = (text: string) => { clearTimeout(timer); timer = setTimeout(() => go({ search: text }), 300); };
</script>

<svelte:head><title>Logs · PBVex</title></svelte:head>

<div class="stack">
  <div class="spread">
    <h1>Logs</h1>
    <div class="row" role="group" aria-label="What to show">
      <a class="tab" href={link('/logs', { function: given.function })} aria-current={runs ? undefined : 'page'}>Messages</a>
      <a class="tab" href={link('/logs', { show: 'runs', function: given.function })} aria-current={runs ? 'page' : undefined}>Runs of functions</a>
    </div>
  </div>
  <div class="row">
    {#if runs}
      <select class="fit" aria-label="Outcome" value={outcome} onchange={(e) => go({ outcome: e.currentTarget.value })}><option value="">Every outcome</option><option value="ok">Worked</option><option value="failed">Failed</option></select>
    {:else}
      <input class="search" type="search" placeholder="Find in messages" aria-label="Find in messages" value={given.search} oninput={(e) => search(e.currentTarget.value)} />
      <select class="fit" aria-label="Level" value={given.level} onchange={(e) => go({ level: e.currentTarget.value })}><option value="">Everything</option><option value="info">Without debug</option><option value="warn">Warnings and errors</option><option value="error">Errors</option></select>
    {/if}
    {#if given.function}<button class="mono" onclick={() => go({ function: '' })} aria-label="Stop showing only {given.function}">{given.function} ×</button>{/if}
    {#if given.requestId && !runs}<button class="mono" onclick={() => go({ requestId: '' })} aria-label="Stop showing only request {given.requestId}">request {given.requestId.slice(0, 12)} ×</button>{/if}
  </div>
  {#if runs}<Runs of={given.function} {outcome} />{:else}<Entries q={given} />{/if}
  <p class="soft small">The server keeps the latest entries in memory. They are gone when it restarts; what it prints stays wherever you collect it.</p>
</div>

<style>
  .search { width: 18rem; }
  .tab { color: var(--soft); text-decoration: none; padding: 0.2rem 0.1rem; margin-left: 0.7rem; border-bottom: 2px solid transparent; }
  .tab[aria-current] { color: var(--text); border-color: var(--accent); }
</style>
