<script lang="ts" module>
  import type { Expression } from '#lib/api.svelte.ts';
  import { fromText, type Comparable } from '#lib/values.ts';
  /** Field, comparison, and the text of the value. */
  export type Condition = [path: string, op: string, text: string];

  export function expression(conditions: Condition[], known: Comparable[]): Expression | undefined {
    const parts = conditions.flatMap(([path, op, text]): Expression[] => {
      const field = known.find((c) => c.path === path);
      if (!field) return [];
      const value = op === 'null' ? null : fromText(field.editor, text);
      return [{ op: op === 'null' ? 'eq' : op, args: [{ op: 'field', field: path }, { op: 'literal', value }] }];
    });
    return parts.length > 1 ? { op: 'and', args: parts } : parts[0];
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { reason } from '#lib/api.svelte.ts';
  import { brief } from '#lib/values.ts';

  let { known, conditions, apply }: { known: Comparable[]; conditions: Condition[]; apply: (c: Condition[]) => void } = $props();
  let rows = $state<Condition[]>(untrack(() => conditions.map((c) => [...c])));
  let error = $state('');
  const names: Record<string, string> = { eq: 'is', neq: 'is not', lt: 'is less than', lte: 'is at most', gt: 'is more than', gte: 'is at least', null: 'is null' };
  const find = (path: string) => known.find((c) => c.path === path) ?? known[0]!;
  const start = (c: Comparable) => (c.editor.kind === 'choice' ? JSON.stringify(c.editor.choices[0]) : c.editor.kind === 'boolean' ? 'true' : '');
  const add = () => rows.push([known[0]!.path, 'eq', start(known[0]!)]);

  function go(e?: SubmitEvent) {
    e?.preventDefault();
    error = '';
    try { expression(rows, known); apply(rows.map((r) => [...r])); } catch (x) { error = reason(x); }
  }
</script>

{#if known.length}
  <form class="stack tight" onsubmit={go}>
    {#each rows as row, i (i)}
      {const field = $derived(find(row[0]))}
      <div class="condition">
        <select aria-label="Field" value={row[0]} onchange={(e) => { const c = find(e.currentTarget.value); rows[i] = [c.path, 'eq', start(c)]; }}>{#each known as c (c.path)}<option>{c.path}</option>{/each}</select>
        <select aria-label="Comparison" bind:value={row[1]}>
          {#each ['eq', 'neq', ...(field.ranged ? ['lt', 'lte', 'gt', 'gte'] : []), ...(field.editor.nullable ? ['null'] : [])] as op (op)}<option value={op}>{names[op]}</option>{/each}
        </select>
        {#if row[1] !== 'null'}
          {#if field.editor.kind === 'choice'}<select aria-label="Value" bind:value={row[2]}>{#each field.editor.choices as c (JSON.stringify(c))}<option value={JSON.stringify(c)}>{brief(c)}</option>{/each}</select>
          {:else if field.editor.kind === 'boolean'}<select aria-label="Value" bind:value={row[2]}><option>true</option><option>false</option></select>
          {:else}<input aria-label="Value" autocomplete="off" bind:value={row[2]} />{/if}
        {:else}<span></span>{/if}
        <button type="button" class="plain" aria-label="Remove this condition" onclick={() => { rows.splice(i, 1); if (!rows.length) go(); }}>×</button>
      </div>
    {/each}
    {#if error}<p class="error small" role="alert">{error}</p>{/if}
    <div class="row">
      {#if rows.length}<button>Apply filter</button><button type="button" class="plain" onclick={add}>Add a condition</button>
      {:else}<button type="button" onclick={add}>Filter</button>{/if}
    </div>
  </form>
{/if}

<style>
  .condition { display: grid; grid-template-columns: minmax(0, 11rem) minmax(0, 9rem) minmax(0, 16rem) auto; gap: 0.35rem; justify-content: start; }
  @media (max-width: 40rem) { .condition { grid-template-columns: 1fr 1fr auto; } .condition > :nth-child(3) { grid-area: 2 / 1 / 3 / 3; } }
</style>
