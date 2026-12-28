<script lang="ts">
  import { api } from '#lib/api.svelte.ts';
  import { exact, happened } from '#lib/format.ts';
  import Json from '#lib/Json.svelte';
  import { every, load } from '#lib/load.svelte.ts';
  import Panel from '#lib/Panel.svelte';
  import Problem from '#lib/Problem.svelte';
  import Status from '#lib/Status.svelte';
  import { act } from '#lib/ui.svelte.ts';

  let { id, title, close, changed }: { id: string; title: (name?: string) => string; close: () => void; changed: () => void } = $props();
  const job = load(() => api.job(id));
  const j = $derived(job.data);
  const open = $derived(j?.status === 'pending' || j?.status === 'running');
  every(2000, () => { if (open && !job.loading) void job.reload(); });
  const change = (f: () => Promise<unknown>, done: string) => act(async () => { await f(); await job.reload(); changed(); }, done);
</script>

<Panel title="Job {id}" {close}>
  <div class="stack inside">
    <Problem from={job} what="this job" />
    {#if j}
      <div class="spread"><Status state={j.status} />
        {#if open}<button class="danger" onclick={() => change(() => api.cancelJob(id), 'Canceled.')}>Cancel it</button>
        {:else}<button onclick={() => change(() => api.retryJob(id), 'It runs again now.')}>Run again</button>{/if}</div>
      <dl class="facts">
        {#if j.function}<dt>Function</dt><dd><a href="#/functions/{encodeURIComponent(j.function)}">{title(j.function)}</a>{j.component ? ` in ${j.component}` : ''}</dd>{/if}
        <dt>Due</dt><dd class="mono">{exact(j.scheduledAt)}</dd>
        {#if happened(j.started)}<dt>Started</dt><dd class="mono">{exact(j.started)}</dd>{/if}
        {#if happened(j.finished)}<dt>Finished</dt><dd class="mono">{exact(j.finished)}</dd>{/if}
        <dt>Attempts</dt><dd>{j.attempts}</dd>
        <dt>Deployment</dt><dd class="mono">{j.deploymentId}</dd>
      </dl>
      {#if j.error}<pre class="error">{j.error}</pre>{/if}
      {#if j.args !== undefined}<Json value={j.args} name="Arguments" />{/if}
      {#if j.status === 'completed'}<Json value={j.result} name="Result" />{/if}
    {/if}
  </div>
</Panel>

<style>
  .inside { padding-bottom: 1.5rem; }
</style>
