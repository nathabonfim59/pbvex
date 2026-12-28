<script lang="ts">
  import { untrack } from 'svelte';
  import { api, reason, type Fn, type RunResult } from '#lib/api.svelte.ts';
  import { clock, duration } from '#lib/format.ts';
  import Json from '#lib/Json.svelte';
  import { load } from '#lib/load.svelte.ts';
  import { link } from '#lib/ui.svelte.ts';
  import { example, parseJson } from '#lib/values.ts';

  let { f, ran }: { f: Fn; ran: () => void } = $props();
  const uid = $props.id();
  let text = $state(untrack(() => JSON.stringify(example(f.args) ?? {}, null, 2)));
  let as = $state('');
  let who = $state('');
  const groups = load(() => api.groups());
  const users = $derived((groups.data?.groups ?? []).filter((g) => !g.admins));

  let error = $state('');
  let busy = $state(false);
  let result = $state.raw<RunResult>();

  async function run(e: SubmitEvent) {
    e.preventDefault();
    [error, busy] = ['', true];
    try {
      const args = parseJson(text);
      if (typeof args !== 'object' || args === null || Array.isArray(args)) throw new Error('The arguments must be an object, such as {}.');
      let account: { group: string; id: string } | undefined;
      if (as) {
        const { accounts } = await api.accounts({ group: as, search: who.trim(), limit: 20 });
        const hit = accounts.find((a) => a.id === who.trim() || a.email === who.trim());
        if (!hit) throw new Error(`There is no account ${who.trim()} in ${as}.`);
        account = { group: as, id: hit.id };
      }
      result = await api.run(f.name, args, account);
      ran();
    } catch (x) { error = reason(x); result = undefined; }
    busy = false;
  }
</script>

<section class="run">
  <form class="stack" onsubmit={run}>
    <h2>Run it</h2>
    <div class="stack tight"><label for="{uid}a">Arguments</label>
      <textarea id="{uid}a" class="mono" spellcheck="false" bind:value={text} onkeydown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}></textarea></div>
    {#if users.length}
      <div class="as">
        <label>Signed in as<select bind:value={as}><option value="">Nobody</option>{#each users as g (g.id)}<option value={g.name}>An account in {g.name}</option>{/each}</select></label>
        {#if as}<label>Email or id<input required autocomplete="off" bind:value={who} /></label>{/if}
      </div>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="row"><button class="main" disabled={busy}>{busy ? 'Running…' : 'Run'}</button>
      {#if f.type !== 'query'}<span class="soft small">This changes the real data of this server.</span>{/if}</div>
  </form>
  <div class="stack" aria-live="polite">
    {#if result}
      <div class="spread"><h2 class={result.ok ? '' : 'error'}>{result.ok ? 'It worked' : 'It failed'}</h2><span class="soft small number">{duration(result.durationMs)} · <a href={link('/logs', { requestId: result.requestId })}>Log of this run</a></span></div>
      {#if result.ok}<Json value={result.value} name="Result" />
      {:else}<pre class="error">{result.error || result.failure}</pre>{#if result.data !== null && result.data !== undefined}<Json value={result.data} name="Data of the error" />{/if}{/if}
      {#if result.logs?.length}<div class="stack tight"><h2>Printed</h2><pre>{result.logs.map((l) => `${clock(l.time)} ${l.level === 'info' || l.level === 'log' ? '' : `${l.level.toUpperCase()} `}${l.message}`).join('\n')}</pre></div>{/if}
    {:else}<p class="soft">{busy ? 'Running…' : 'The result appears here.'}</p>{/if}
  </div>
</section>

<style>
  .run { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(22rem, 100%), 1fr)); gap: 1.5rem; border: 1px solid var(--line); border-radius: var(--radius); padding: 1rem 1.1rem; }
  textarea { field-sizing: content; min-height: 6rem; max-height: 24rem; }
  .as { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 0.6rem; }
</style>
