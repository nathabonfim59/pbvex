<script lang="ts">
  import { api } from '#lib/api.svelte.ts';
  import { clock, exact } from '#lib/format.ts';
  import { follow } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import Status from '#lib/Status.svelte';
  import { link } from '#lib/ui.svelte.ts';
  import { brief } from '#lib/values.ts';

  let { q, short = false }: { q: { level?: string; function?: string; requestId?: string; search?: string }; short?: boolean } = $props();
  const log = follow(async (x) => { const r = await api.logs({ ...q, ...x }); return { stream: r.stream, items: r.entries }; });
  const shown = $derived(short ? log.items.slice(0, 8) : log.items);
  // The one field that says most about an entry is shown without opening it.
  const hint = (f: Record<string, unknown>) => brief((f.error ?? f.function ?? '') as string, 90);
</script>

<Problem from={log} what="logs" />
{#if log.restarted}<p class="soft small">The server started again, and its earlier entries are gone.</p>{/if}
{#if shown.length}
  {#if !short}<div class="bar"><button class="plain small" onclick={() => (log.paused = !log.paused)}>{log.paused ? 'Go on' : 'Pause'}</button><span class="soft small">{log.paused ? 'New entries wait.' : 'New entries appear by themselves.'}</span></div>{/if}
  <ul class={{ old: log.loading && !log.paused }}>
    {#each shown as x (x.seq)}
      <li><details>
        <summary><span class="mono soft" title={exact(x.time)}>{clock(x.time)}</span><span class="level small"><Status state={x.level} /></span><span class="text">{x.message.split('\n')[0]}</span><span class="mono soft hint">{hint(x.fields)}</span></summary>
        <div class="stack more">
          {#if x.message.includes('\n')}<pre>{x.message}</pre>{/if}
          <dl class="facts small">
            <dt>Time</dt><dd class="mono">{exact(x.time)}</dd>
            {#each Object.entries(x.fields) as [k, v] (k)}
              <dt>{k}</dt>
              <dd class="mono">{#if k === 'function'}<a href="#/functions/{encodeURIComponent(String(v))}">{v}</a>{:else if k === 'requestId'}<a href={link('/logs', { requestId: String(v) })}>{v}</a>{:else}<span class="pre">{typeof v === 'string' ? v : brief(v, 8000)}</span>{/if}</dd>
            {/each}
          </dl>
        </div>
      </details></li>
    {/each}
  </ul>
{/if}
{#if !log.missing && (!short || !shown.length)}<More list={log} none={short ? 'None since the server started.' : Object.values(q).some(Boolean) ? 'No entry matches.' : 'Nothing happened since the server started.'} />{/if}

<style>
  .bar { display: flex; gap: 0.4rem; align-items: center; }
  .bar button { min-height: 1.6rem; }
  ul { list-style: none; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: var(--radius); }
  li + li { border-top: 1px solid var(--line); }
  summary { display: grid; grid-template-columns: 6.6rem 4.6rem minmax(12rem, 1fr) minmax(0, 1fr); gap: 0.7rem; padding: 0.3rem 0.7rem; cursor: pointer; align-items: baseline; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary:hover, details[open] summary { background: var(--sunk); }
  summary:focus-visible { outline-offset: -2px; }
  .text { overflow-wrap: anywhere; }
  .hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
  .more { padding: 0.6rem 0.7rem 0.9rem; }
  .pre { white-space: pre-wrap; }
  @media (max-width: 48rem) { summary { grid-template-columns: auto 1fr; gap: 0 0.7rem; padding-block: 0.45rem; } .text { grid-column: 1 / -1; } .hint { display: none; } }
</style>
