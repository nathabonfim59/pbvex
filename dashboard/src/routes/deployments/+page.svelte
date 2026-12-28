<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, Failure, reason, type Deployment } from '#lib/api.svelte.ts';
  import { bytes, exact, many, when } from '#lib/format.ts';
  import Json from '#lib/Json.svelte';
  import { load } from '#lib/load.svelte.ts';
  import Panel from '#lib/Panel.svelte';
  import Problem from '#lib/Problem.svelte';
  import Status from '#lib/Status.svelte';
  import { asked, copy, link, say, sure } from '#lib/ui.svelte.ts';

  const list = load(() => api.deployments());
  const id = $derived(asked(page.url).get('id'));
  const about = load(async () => (id ? api.deployment(id) : undefined));
  const active = $derived(list.data?.deployments.find((d) => d.active));

  let busy = $state('');
  let refused = $state<{ message: string; cause: string; requestId: string }>();
  const short = (x: string) => x.replace(/^dep_/, '').slice(0, 12);

  async function change(d: Deployment, back: boolean) {
    if (!(await sure({
      title: back ? 'Go back to the deployment before?' : 'Activate this deployment?',
      text: `The app runs ${short(d.deploymentId)} from now on, for everybody. ${back ? 'The migrations of the active deployment are undone, which can change documents.' : 'Its migrations run, which can change documents.'} If the documents don’t fit its schema, nothing changes.`,
      go: back ? 'Go back' : 'Activate',
    }))) return;
    [busy, refused] = [d.deploymentId, undefined];
    try {
      // The server is told which deployment to leave, and goes back to the one before it.
      await (back ? api.rollback(active!.deploymentId) : api.activate(d.deploymentId));
      say(`${short(d.deploymentId)} is active.`);
    } catch (e) {
      const requestId = e instanceof Failure ? e.requestId : '';
      let cause = '';
      // The answer doesn't say why. The log does.
      if (requestId) try { const { entries } = await api.logs({ requestId, limit: 20 }); cause = String(entries.find((x) => x.fields.error)?.fields.error ?? ''); } catch { /* then without */ }
      refused = { message: reason(e), cause, requestId };
    }
    busy = '';
    await list.reload();
  }
</script>

<svelte:head><title>Deployments · PBVex</title></svelte:head>

<div class="stack">
  <div class="spread"><h1>Deployments</h1><button onclick={() => list.reload()}>Refresh</button></div>
  <Problem from={list} what="deployments" />
  {#if refused}<div class="refused" role="alert"><p class="error">{refused.message}{#if refused.cause} {refused.cause}{/if}</p><p class="soft small">Nothing changed.{#if refused.requestId} <a href={link('/logs', { requestId: refused.requestId })}>What the log says</a>{/if}</p></div>{/if}
  {#if list.data?.deployments.length}
    <div class="scroll"><table>
      <thead><tr><th>Deployment</th><th>Uploaded</th><th>Holds</th><th class="end">Bundle</th><th></th></tr></thead>
      <tbody>
        {#each list.data.deployments as d (d.deploymentId)}
          <tr>
            <td><a class="mono" data-sveltekit-reset="false" href={link('/deployments', { id: d.deploymentId })} title={d.deploymentId}>{short(d.deploymentId)}</a></td>
            <td title={exact(d.createdAt)}>{when(d.createdAt)}</td>
            <td class="soft">{many(d.counts.functions, 'function')}, {many(d.counts.tables, 'table')}{d.counts.crons ? `, ${many(d.counts.crons, 'schedule')}` : ''}{d.counts.components ? `, ${many(d.counts.components, 'component')}` : ''}</td>
            <td class="end number">{bytes(d.bundle.size)}</td>
            <td class="end">{#if d.active}<Status state="active" />{:else}<button disabled={!!busy} onclick={() => change(d, d.previous)}>{busy === d.deploymentId ? 'Activating…' : d.previous ? 'Go back to it' : 'Activate'}</button>{/if}</td>
          </tr>
        {/each}
      </tbody>
    </table></div>
    <p class="soft small">The server keeps only the latest deployments. A backup before you change to another one is a good idea if it has migrations.</p>
  {:else if list.data}
    <section class="stack tight"><p>Nothing is deployed yet. In the directory of your app:</p><pre>npx pbvex deploy --url {location.origin}</pre></section>
  {:else if list.loading}<p class="soft">Loading…</p>{/if}
</div>

{#if id}
  <Panel title="Deployment {short(id)}" close={() => goto(link('/deployments'), { reset: false })}>
    <div class="stack inside">
      <Problem from={about} what="this deployment" />
      {#if about.data}
        <dl class="facts">
          <dt>Id</dt><dd class="mono">{about.data.deploymentId} <button class="plain small" onclick={() => copy(id)}>Copy</button></dd>
          <dt>Uploaded</dt><dd class="mono">{exact(about.data.createdAt)}</dd>
          <dt>Activated</dt><dd class="mono">{exact(about.data.activatedAt) || 'never'}</dd>
          <dt>Bundle</dt><dd>{bytes(about.data.bundle.size)}<br /><span class="mono soft">{about.data.bundle.sha256}</span></dd>
        </dl>
        <Json value={about.data.manifest} name="Manifest" />
      {:else if about.loading}<p class="soft">Loading…</p>{/if}
    </div>
  </Panel>
{/if}

<style>
  td { white-space: nowrap; }
  .refused { border: 1px solid var(--bad); border-radius: var(--radius); padding: 0.6rem 0.9rem; }
  .inside { padding-bottom: 1.5rem; }
  .inside .facts { grid-template-columns: 7rem minmax(0, 1fr); }
  .facts button { min-height: 0; padding-block: 0; }
  .inside :global(pre) { max-height: none; }
</style>
