<script lang="ts" module>
  import { editorOf, fromText, same, toText, type Validator, type Wire } from '#lib/values.ts';
  export type Draft = { set: boolean; isNull: boolean; text: string };
  export function draft(v: Validator, value: Wire | undefined): Draft {
    const e = editorOf(v);
    return { set: value !== undefined, isNull: value === null && e.nullable, text: value === null && e.nullable ? '' : toText(e, value) };
  }
  /** The value of a draft, or `undefined` when the field is left out. Throws what is wrong with it. */
  export function valueOf(v: Validator, d: Draft): Wire | undefined {
    if (!d.set) return undefined;
    return d.isNull ? null : fromText(editorOf(v), d.text);
  }
  export const changed = (v: Validator, d: Draft, before: Wire | undefined): boolean => {
    try { return !same(valueOf(v, d), before); } catch { return true; }
  };
</script>

<script lang="ts">
  import { brief, bytesLength, idTable, typeText } from '#lib/values.ts';

  let { name, validator, value = $bindable(), before, fresh, error, follow }:
    { name: string; validator: Validator; value: Draft; before: Wire | undefined; fresh: boolean; error: string; follow: (id: string) => string } = $props();
  const uid = $props.id();
  const editor = $derived(editorOf(validator));
  // A default fills in what a new document leaves out.
  const canLeave = $derived(editor.optional || (fresh && validator.type === 'defaulted'));
  const size = $derived(bytesLength(before));
  function put() {
    const e = editor;
    value = { set: true, isNull: false, text: e.kind === 'choice' ? JSON.stringify(e.choices[0]) : e.kind === 'boolean' ? 'false' : e.kind === 'json' ? '' : value.text };
  }
</script>

<div class={['field', { changed: !fresh && changed(validator, value, before) }]}>
  <div class="spread">
    <label for={uid}>{name} <span class="soft small mono">{typeText(validator)}</span></label>
    <span class="row">
      {#if value.set && editor.nullable}<label class="check small"><input type="checkbox" bind:checked={value.isNull} />null</label>{/if}
      {#if canLeave && value.set}<button type="button" class="plain small" onclick={() => (value.set = false)}>Leave out</button>{/if}
    </span>
  </div>
  {#if !value.set}
    <button type="button" id={uid} class="empty" onclick={put}><span class="soft">{fresh && validator.type === 'defaulted' ? `default: ${brief(validator.defaultValue)}` : 'not set'}</span><span class="plain">Set</span></button>
  {:else if value.isNull}<p class="soft mono null" id={uid}>null</p>
  {:else if editor.kind === 'boolean'}
    <select id={uid} bind:value={value.text}><option value="false">false</option><option value="true">true</option></select>
  {:else if editor.kind === 'choice'}
    <select id={uid} bind:value={value.text}>{#each editor.choices as c (JSON.stringify(c))}<option value={JSON.stringify(c)}>{brief(c)}</option>{/each}</select>
  {:else if editor.kind === 'number' || editor.kind === 'integer'}
    <input id={uid} class="mono" inputmode={editor.kind === 'number' ? 'decimal' : 'numeric'} autocomplete="off" bind:value={value.text} aria-invalid={!!error} />
  {:else if editor.kind === 'id' || editor.kind === 'image'}
    <input id={uid} class="mono" autocomplete="off" spellcheck="false" bind:value={value.text} aria-invalid={!!error} />
    {#if idTable(value.text)}<a class="small" href={follow(value.text)}>Open the document in {idTable(value.text)}</a>{/if}
  {:else}
    <textarea id={uid} class={{ mono: editor.kind === 'json' }} rows="1" spellcheck={editor.kind === 'text'} bind:value={value.text} aria-invalid={!!error}></textarea>
    {#if size !== undefined}<span class="soft small">{size} bytes, in base64</span>{/if}
  {/if}
  {#if error}<p class="error small" role="alert">{error}</p>{/if}
</div>

<style>
  .field { display: grid; gap: 0.25rem; border-left: 3px solid transparent; padding-left: 0.6rem; margin-left: calc(-0.6rem - 3px); }
  .changed { border-color: var(--accent); }
  .field > .spread { min-height: 1.9rem; flex-wrap: nowrap; }
  .field > .spread > label { display: block; min-width: 0; overflow-wrap: anywhere; }
  .field > .spread > .row { flex: none; flex-wrap: nowrap; }
  .spread button { min-height: 1.6rem; }
  textarea { field-sizing: content; min-height: 2.1rem; max-height: 22rem; }
  .empty { justify-content: space-between; border-style: dashed; font-weight: 400; background: none; }
  .empty .plain { font-size: 0.88rem; }
  .null { padding: 0.35rem 0; }
</style>
