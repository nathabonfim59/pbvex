<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, type Job } from '#lib/api.svelte.ts';
  import { exact, when } from '#lib/format.ts';
  import { every, load, pages } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import Status from '#lib/Status.svelte';
  import { act, asked, link } from '#lib/ui.svelte.ts';
  import JobPanel from './JobPanel.svelte';

  const q = $derived(asked(page.url));
  const status = $derived(q.get('status') ?? '');
  const crons = load(() => api.crons());
  const jobs = pages<Job, number>(async (cursor) => { const r = await api.jobs({ status, limit: 50, cursor }); return { items: r.items, next: r.nextCursor ?? null, rest: r.total }; });
  const functions = load(() => api.functions());
  const title = (name?: string) => functions.data?.functions.find((f) => f.name === name)?.export ?? name ?? 'unknown';

  // While something is going on, look again. Not with more than one page open, which would close the others.
  every(3000, () => { if (!jobs.loading && jobs.items.length <= 50 && jobs.items.some((j) => j.status === 'running' || (j.status === 'pending' && Date.parse(j.scheduledAt) < Date.now() + 3000))) void jobs.reload(); });

  const id = $derived(q.get('id'));
  const go = (more: Record<string, string | undefined>) => goto(link('/jobs', { status, ...more }), { reset: false });
  const run = (name: string) => act(async () => { const { jobId } = await api.runCron(name); void jobs.reload(); await go({ id: jobId }); });
  const turn = (on: boolean) => act(async () => { await api.switchCrons(on); await crons.reload(); });
</script>

<svelte:head><title>Jobs · PBVex</title></svelte:head>

<div class="stack page">
  <h1>Jobs</h1>
  <section class="stack">
    <div class="spread"><h2>Schedules</h2>{#if crons.data?.on && crons.data.crons.length}<button onclick={() => turn(false)}>Turn off</button>{/if}</div>
    {#if crons.data && !crons.data.on}<div class="spread" role="status"><span>Schedules are off, so none of them runs by itself.</span><button class="main" onclick={() => turn(true)}>Turn on</button></div>{/if}
    <Problem from={crons} what="schedules" />
    {#if crons.data?.crons.length}
      <div class="scroll"><table>
        <thead><tr><th>Name</th><th>When, in UTC</th><th>Function</th><th>Next</th><th></th></tr></thead>
        <tbody>
          {#each crons.data.crons as c (c.name)}
            <tr><td><strong>{c.name}</strong></td><td class="mono">{c.schedule}</td><td><a href="#/functions/{encodeURIComponent(c.function)}">{title(c.function)}</a></td><td title={exact(c.nextRun)}>{when(c.nextRun) || (crons.data.on ? 'never' : 'off')}</td><td class="end"><button onclick={() => run(c.name)}>Run now</button></td></tr>
          {/each}
        </tbody>
      </table></div>
    {:else if crons.data}<p class="soft">The active deployment has none.</p>{/if}
  </section>
  <section class="stack">
    <div class="spread"><h2>Queue and history</h2>
      <div class="row">
        <select class="fit" aria-label="Status" value={status} onchange={(e) => go({ status: e.currentTarget.value })}><option value="">Every status</option>{#each ['pending', 'running', 'completed', 'failed', 'canceled'] as s (s)}<option value={s}>{s}</option>{/each}</select>
        <button onclick={() => jobs.reload()}>Refresh</button>
      </div>
    </div>
    <Problem from={jobs} what="jobs" />
    {#if jobs.items.length}
      <div class="scroll"><table>
        <thead><tr><th>Due</th><th>Function</th><th>Status</th><th>Attempts</th><th>Job</th></tr></thead>
        <tbody>
          {#each jobs.items as j (j.id)}
            <tr><td title={exact(j.scheduledAt)}>{when(j.scheduledAt)}</td><td>{title(j.function)}{#if j.component}<span class="soft"> in {j.component}</span>{/if}</td><td><Status state={j.status} /></td><td class="number">{j.attempts}</td><td class="mono"><a data-sveltekit-reset="false" href={link('/jobs', { status, id: j.id })}>{j.id}</a></td></tr>
          {/each}
        </tbody>
      </table></div>
    {/if}
    <More list={jobs} none={status ? `No job is ${status}.` : 'No function has scheduled anything yet.'} />
  </section>
</div>

{#if id}{#key id}<JobPanel {id} {title} close={() => go({})} changed={() => jobs.reload()} />{/key}{/if}

<style>
  .page { gap: 1.8rem; }
  td { white-space: nowrap; }
</style>
