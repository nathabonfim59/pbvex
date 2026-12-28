<script lang="ts">
  import { api } from '#lib/api.svelte.ts';
  import { clock, duration, exact } from '#lib/format.ts';
  import { follow } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import Status from '#lib/Status.svelte';
  import { link } from '#lib/ui.svelte.ts';

  let { of = '', outcome = '', short = false }: { of?: string; outcome?: string; short?: boolean } = $props();
  const runs = follow(async (q) => { const r = await api.runs({ ...q, function: of, outcome }); return { stream: r.stream, items: r.runs }; });
  const shown = $derived(short ? runs.items.slice(0, 10) : runs.items);
  export const reload = () => runs.reload();
</script>

<Problem from={runs} what="runs" />
{#if shown.length}
  <div class="scroll">
    <table>
      <thead><tr><th>Time</th>{#if !of}<th>Function</th>{/if}<th>Outcome</th><th>Took</th><th>Called by</th><th>Request</th></tr></thead>
      <tbody>
        {#each shown as r (r.seq)}
          <tr>
            <td class="mono soft" title={exact(r.time)}>{clock(r.time)}</td>
            {#if !of}<td class="mono"><a href="#/functions/{encodeURIComponent(r.function)}">{r.function}</a></td>{/if}
            <td><Status state={r.outcome} /></td>
            <td class="number">{duration(r.durationMs)}</td>
            <td class="soft">{r.origin.replace(/_/g, ' ')}</td>
            <td class="mono"><a href={link('/logs', { requestId: r.requestId })}>{r.requestId.slice(0, 12)}</a></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
{#if !runs.missing && (!short || !shown.length)}<More list={runs} none="Nothing ran since the server started." />{/if}

<style>
  td { white-space: nowrap; }
</style>
