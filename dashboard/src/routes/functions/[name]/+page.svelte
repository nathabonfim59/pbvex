<script lang="ts">
  import { page } from '$app/state';
  import { api } from '#lib/api.svelte.ts';
  import { load } from '#lib/load.svelte.ts';
  import Problem from '#lib/Problem.svelte';
  import { copy, link } from '#lib/ui.svelte.ts';
  import { typeText } from '#lib/values.ts';
  import { kinds } from '../kinds.ts';
  import Runs from '../../logs/Runs.svelte';
  import RunForm from './RunForm.svelte';

  const name = $derived(page.params.name ?? '');
  const functions = load(() => api.functions());
  const f = $derived(functions.data?.functions.find((x) => x.name === name));
  const address = $derived(f?.route ? `${location.origin}/api/pbvex${f.route.path || f.route.prefix}` : '');
  let runs = $state<{ reload: () => unknown }>();
</script>

<svelte:head><title>{f?.export ?? 'Function'} · PBVex</title></svelte:head>

<div class="stack">
  <p class="small"><a href="#/functions">Functions</a></p>
  <Problem from={functions} what="functions" />
  {#if functions.data && !f}<h1>There is no such function</h1><p class="soft">The active deployment doesn’t have {name}.</p>
  {:else if f}
    <div><h1>{f.export}</h1><p class="soft">{kinds[f.type]}{f.visibility === 'internal' ? ', internal: only other functions can call it' : ''}, in <span class="mono">{f.module}</span></p></div>
    <dl class="facts">
      <dt>Name</dt><dd class="mono">{f.name}</dd>
      {#if f.component}<dt>Component</dt><dd>{f.component}</dd>{/if}
      {#if f.route}<dt>Answers</dt><dd class="mono">{f.route.method} {address}{f.route.path ? '' : '…'} <button class="plain small" onclick={() => copy(address)}>Copy</button></dd>
      {:else}<dt>Arguments</dt><dd class="mono">{f.args ? typeText(f.args) : 'not declared'}</dd><dt>Returns</dt><dd class="mono">{f.returns ? typeText(f.returns) : 'not declared'}</dd>{/if}
    </dl>
    {#if !f.route}{#key f.name}<RunForm {f} ran={() => runs?.reload()} />{/key}{/if}
    <section class="stack">
      <div class="spread"><h2>Latest runs</h2><a class="small" href={link('/logs', { function: f.name })}>Its log</a></div>
      <Runs bind:this={runs} of={f.name} short />
    </section>
  {/if}
</div>
