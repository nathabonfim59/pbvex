<script lang="ts">
  import { untrack } from 'svelte';
  import { api, reason, type Doc, type Table } from '#lib/api.svelte.ts';
  import { exact } from '#lib/format.ts';
  import Panel from '#lib/Panel.svelte';
  import { copy, say, sure } from '#lib/ui.svelte.ts';
  import type { Wire } from '#lib/values.ts';
  import Field, { changed, draft, valueOf, type Draft } from './Field.svelte';

  /** `doc` is the document to change, or nothing for a new one. */
  let { table, doc, close, saved, remove, follow }:
    { table: Table; doc: Doc | undefined; close: () => void; saved: (doc: Doc) => void; remove: (id: string) => Promise<boolean>; follow: (id: string) => string } = $props();

  // The panel is made anew for each document, so what it starts from never changes.
  const fields = untrack(() => Object.entries(table.fields));
  const before = untrack(() => doc);
  let drafts = $state<Record<string, Draft>>(Object.fromEntries(fields.map(([name, v]) => {
    const d = draft(v, before?.[name]);
    // A new document starts with everything it needs, ready to be typed in.
    if (!before && v.type !== 'optional' && v.type !== 'defaulted') Object.assign(d, starting(v));
    return [name, d];
  })));
  function starting(v: (typeof fields)[number][1]): Partial<Draft> {
    const parts = v.type === 'union' ? v.validators : [v];
    return { set: true, text: v.type === 'boolean' ? 'false' : parts[0]?.type === 'literal' ? JSON.stringify(parts[0].value) : '' };
  }

  let errors = $state<Record<string, string>>({});
  let error = $state('');
  let busy = $state(false);
  const dirty = $derived(fields.some(([name, v]) => (before ? changed(v, drafts[name]!, before[name]) : drafts[name]!.text !== '' && drafts[name]!.text !== starting(v).text)));

  async function save(e: SubmitEvent) {
    e.preventDefault();
    [errors, error] = [{}, ''];
    const set: Record<string, Wire> = {};
    const unset: string[] = [];
    for (const [name, v] of fields) {
      try {
        const value = valueOf(v, drafts[name]!);
        if (before && !changed(v, drafts[name]!, before[name])) continue;
        if (value !== undefined) set[name] = value; else if (before) unset.push(name);
      } catch (x) { errors[name] = reason(x); }
    }
    if (Object.keys(errors).length) return;
    busy = true;
    try {
      const { document } = before ? await api.changeDocument(before._id, table.component, set, unset) : await api.addDocument(table.component, table.name, set);
      say(before ? 'Saved.' : 'Added.');
      saved(document);
    } catch (x) {
      error = reason(x);
      const at = /^field "([^".[]+)/.exec(error)?.[1];
      if (at && at in table.fields) { errors[at] = error.replace(/^field "[^"]+": /, ''); error = ''; }
    }
    busy = false;
  }
  const leave = () => !dirty || sure({ title: 'Close without saving?', text: 'What you changed here is lost.', go: 'Close', danger: true });
</script>

<Panel title={before ? `Document in ${table.name}` : `New document in ${table.name}`} {close} {leave}>
  <form class="stack" onsubmit={save}>
    {#if before}
      <dl class="facts small">
        <dt>_id</dt><dd class="mono">{before._id} <button type="button" class="plain small" onclick={() => copy(before._id)}>Copy</button></dd>
        <dt>_creationTime</dt><dd class="mono">{exact(before._creationTime)}</dd>
      </dl>
    {/if}
    {#each fields as [name, validator] (name)}
      <Field {name} {validator} bind:value={drafts[name]!} before={before?.[name]} fresh={!before} error={errors[name] ?? ''} {follow} />
    {:else}<p class="soft">This table has no fields.</p>{/each}
    <div class="foot">
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="spread">
        <div class="row"><button class="main" disabled={busy || (!!before && !dirty)}>{before ? 'Save changes' : 'Add document'}</button>
          {#if before && dirty}<span class="soft small">Only the marked fields are sent.</span>{/if}</div>
        {#if before}<button type="button" class="plain danger" onclick={async () => { if (await remove(before._id)) close(); }}>Delete</button>{/if}
      </div>
    </div>
  </form>
</Panel>

<style>
  .foot { position: sticky; bottom: 0; background: var(--page); border-top: 1px solid var(--line); padding: 0.8rem 0 1rem; display: grid; gap: 0.5rem; z-index: 2; }
  .facts { grid-template-columns: 7.5rem minmax(0, 1fr); }
  .facts button { min-height: 0; padding-block: 0; }
</style>
