<script lang="ts">
  import { api } from '#lib/api.svelte.ts';
  import { bytes, count, duration, many, when } from '#lib/format.ts';
  import { every, load } from '#lib/load.svelte.ts';
  import Problem from '#lib/Problem.svelte';
  import { link } from '#lib/ui.svelte.ts';
  import Entries from './logs/Entries.svelte';

  const overview = load(() => api.overview());
  const o = $derived(overview.data);
  every(10_000, () => { if (o && !overview.loading) void overview.reload(); });
</script>

<svelte:head><title>Overview · PBVex</title></svelte:head>

<div class="stack page">
  <h1>Overview</h1>
  <Problem from={overview} what="an overview" />
  {#if o}
    {#if !o.activeDeployment}
      <section class="start stack">
        <div><h2>Deploy your first app</h2><p class="soft">In a directory with a PBVex app, or in a new one after <code>npx pbvex init</code>:</p></div>
        <pre>npx pbvex deploy --url {location.origin}</pre>
      </section>
    {/if}
    <dl class="facts">
      <dt>Deployment</dt><dd>{#if o.activeDeployment}<a href="#/deployments"><span class="mono">{o.activeDeployment.deploymentId.replace(/^dep_/, '').slice(0, 12)}</span></a>, active since {when(o.activeDeployment.activatedAt)}{:else}none{/if}</dd>
      <dt>Data</dt><dd><a href="#/data">{many(o.counts.documents, 'document')}</a> in {many(o.counts.tables, 'table')}{o.databaseBytes === null ? '' : `. The database takes ${bytes(o.databaseBytes)}.`}</dd>
      <dt>Files</dt><dd><a href="#/files">{many(o.counts.files, 'file')}</a>, {bytes(o.counts.fileBytes)}</dd>
      <dt>Accounts</dt><dd><a href="#/accounts">{many(o.counts.accounts, 'account')}</a> and {many(o.counts.admins, 'administrator')}</dd>
      <dt>Jobs</dt><dd><a href={link('/jobs', { status: 'pending' })}>{count(o.counts.jobs.pending ?? 0)} waiting</a>, {count(o.counts.jobs.running ?? 0)} running, <a class={o.counts.jobs.failed ? 'error' : ''} href={link('/jobs', { status: 'failed' })}>{count(o.counts.jobs.failed ?? 0)} failed</a></dd>
      <dt>Server</dt><dd>{o.version}, running for {duration(Date.parse(o.now) - Date.parse(o.startedAt))}</dd>
    </dl>
    <section class="stack"><div class="spread"><h2>Warnings and errors</h2><a class="small" href="#/logs">All logs</a></div><Entries q={{ level: 'warn' }} short /></section>
  {:else if overview.missing}
    <p>The other pages show what this server has.</p>
  {:else if overview.loading}<p class="soft">Loading…</p>{/if}
</div>

<style>
  .page { gap: 1.6rem; }
  .start { border: 1px solid var(--accent); border-radius: var(--radius); padding: 1rem 1.1rem; }
</style>
