<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, type Doc } from '#lib/api.svelte.ts';
  import { count, exact, many, when } from '#lib/format.ts';
  import { load, pages } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import { act, asked, link, say, sure } from '#lib/ui.svelte.ts';
  import { brief, comparables, idTable, shortId } from '#lib/values.ts';
  import Editor from './Editor.svelte';
  import Filter, { expression, type Condition } from './Filter.svelte';

  // What is shown is all in the address, so that it can be kept, sent and gone back to.
  const q = $derived(asked(page.url));
  const component = $derived(q.get('c') ?? '');
  const tables = load(() => api.tables());
  const list = $derived(tables.data?.tables ?? []);
  const table = $derived(list.find((t) => t.component === component && t.name === q.get('t')) ?? (q.get('t') ? undefined : list[0]));
  const known = $derived(table ? [...comparables(table.fields), { path: '_id', editor: { kind: 'id' as const, optional: false, nullable: false }, ranged: false }] : []);
  const conditions = $derived.by((): Condition[] => { try { const x = JSON.parse(q.get('f') ?? '[]'); return Array.isArray(x) ? x.filter((c) => Array.isArray(c) && c.length === 3 && c.every((y) => typeof y === 'string')) : []; } catch { return []; } });
  const sort = $derived(q.get('s') ?? 'desc');
  const go = (more: Record<string, string | undefined>) => goto(link('/data', { c: table?.component, t: table?.name, f: q.get('f') ?? undefined, s: q.get('s') ?? undefined, ...more }), { reset: false });
  const to = (id: string) => link('/data', { c: component, t: idTable(id), id });

  const key = $derived(JSON.stringify([table?.component, table?.name, conditions, sort]));
  const docs = pages<Doc>(async (cursor) => {
    const [c, name, f, s] = JSON.parse(key) as [string, string | null, Condition[], string];
    // The tables aren’t there yet.
    if (name === null) return { items: [], next: null };
    const [order, index] = s.split(' ') as ['asc' | 'desc', string | undefined];
    const filter = expression(f, comparables(list.find((t) => t.component === c && t.name === name)!.fields).concat({ path: '_id', editor: { kind: 'id', optional: false, nullable: false }, ranged: false }));
    const r = await api.documents({ component: c, table: name, order, limit: 50, cursor, ...(index ? { index: { name: index } } : {}), ...(filter ? { filter } : {}) });
    return { items: r.documents, next: r.nextCursor };
  });

  let chosen = $state<string[]>([]);
  $effect(() => { void key; chosen = []; });
  const columns = $derived(table ? Object.keys(table.fields) : []);

  // The document in the panel: one of the list, or one that a link led to.
  const openId = $derived(q.get('id'));
  const other = load(async () => (openId && openId !== 'new' && !docs.items.some((d) => d._id === openId) ? (await api.document(openId, component)).document : undefined));
  const opened = $derived(openId ? (docs.items.find((d) => d._id === openId) ?? (other.data?._id === openId ? other.data : undefined)) : undefined);
  const close = () => go({ id: undefined });

  async function remove(ids: string[]): Promise<boolean> {
    if (!table || !(await sure({ title: `Delete ${many(ids.length, 'document')}?`, text: 'There is no way to get them back. Documents that refer to them keep the id.', go: 'Delete', danger: true }))) return false;
    const c = table.component;
    const ok = await act(async () => { const { deleted } = await api.deleteDocuments(c, ids); say(`Deleted ${many(deleted, 'document')}.`); });
    if (ok) { docs.items = docs.items.filter((d) => !ids.includes(d._id)); chosen = []; void tables.reload(); }
    return ok;
  }
  function saved(doc: Doc) {
    const i = docs.items.findIndex((d) => d._id === doc._id);
    if (i >= 0) docs.items[i] = doc; else { void docs.reload(); void tables.reload(); }
    void close();
  }
</script>

<svelte:head><title>{table ? `${table.name} · ` : ''}Data · PBVex</title></svelte:head>

{#if !tables.data}
  <div class="stack"><h1>Data</h1><Problem from={tables} what="tables" />{#if tables.loading}<p class="soft">Loading…</p>{/if}</div>
{:else if !list.length}
  <div class="stack"><h1>Data</h1><p class="soft">There are no tables yet. They come with the schema of your first deployment: <code>npx pbvex deploy</code></p></div>
{:else}
  <div class="both">
    <nav aria-label="Tables">
      {#each list as t, i (`${t.component}/${t.name}`)}
        {#if t.component !== (list[i - 1]?.component ?? '')}<p class="soft small component">{t.component}</p>{/if}
        <a href={link('/data', { c: t.component, t: t.name })} aria-current={t === table ? 'page' : undefined}><span>{t.name}</span><span class="soft small number">{count(t.documents)}</span></a>
      {/each}
    </nav>
    <label class="pick">Table
      <select value={table ? `${table.component}/${table.name}` : ''} onchange={(e) => { const v = e.currentTarget.value; const at = v.lastIndexOf('/'); void goto(link('/data', { c: v.slice(0, at), t: v.slice(at + 1) })); }}>
        {#each list as t (`${t.component}/${t.name}`)}<option value="{t.component}/{t.name}">{t.component ? `${t.component}: ` : ''}{t.name} ({count(t.documents)})</option>{/each}
      </select>
    </label>

    {#if !table}<p class="soft">There is no table called {q.get('t')}{component ? ` in ${component}` : ''}. The active deployment may have dropped it.</p>
    {:else}
      <section class="stack" aria-label={table.name}>
        <div class="spread">
          <h1>{table.name}</h1>
          <div class="row">
            <select class="fit" aria-label="Order" value={sort} onchange={(e) => go({ s: e.currentTarget.value })}>
              <option value="desc">Newest first</option><option value="asc">Oldest first</option>
              {#each table.indexes ?? [] as x (x.name)}<option value="asc {x.name}">{x.name}, rising</option><option value="desc {x.name}">{x.name}, falling</option>{/each}
            </select>
            <button onclick={() => { void docs.reload(); void tables.reload(); }}>Refresh</button>
            <button class="main" onclick={() => go({ id: 'new' })}>New document</button>
          </div>
        </div>
        {#key `${table.component}/${table.name}/${q.get('f')}`}<Filter {known} {conditions} apply={(c) => go({ f: c.length ? JSON.stringify(c) : undefined })} />{/key}
        <Problem from={docs} what="documents" />
        {#if chosen.length}
          <div class="row chosen"><strong>{many(chosen.length, 'document')} chosen</strong><button class="danger" onclick={() => remove([...chosen])}>Delete</button><button class="plain" onclick={() => (chosen = [])}>Choose none</button></div>
        {/if}
        {#if docs.items.length}
          <div class={['scroll', { old: docs.loading }]}>
            <table>
              <thead><tr>
                <th class="box"><input type="checkbox" aria-label="Choose all that are shown" checked={chosen.length === docs.items.length} indeterminate={chosen.length > 0 && chosen.length < docs.items.length} onchange={(e) => (chosen = e.currentTarget.checked ? docs.items.slice(0, 200).map((d) => d._id) : [])} /></th>
                <th>_id</th>{#each columns as c (c)}<th>{c}</th>{/each}<th>_creationTime</th>
              </tr></thead>
              <tbody>
                {#each docs.items as d (d._id)}
                  <tr class={{ on: chosen.includes(d._id) }}>
                    <td class="box"><input type="checkbox" aria-label="Choose {shortId(d._id)}" value={d._id} bind:group={chosen} /></td>
                    <td class="mono"><a data-sveltekit-reset="false" href={link('/data', { c: table.component, t: table.name, f: q.get('f') ?? undefined, s: q.get('s') ?? undefined, id: d._id })} title={d._id}>{shortId(d._id)}</a></td>
                    {#each columns as c (c)}
                      {const v = $derived(d[c])}
                      {const target = $derived(idTable(v))}
                      <td class={{ mono: typeof v !== 'string' }}>
                        {#if v === undefined}<span class="soft" title="not set">–</span>
                        {:else if v === null}<span class="soft">null</span>
                        {:else if target}<a class="mono" href={to(v as string)} title="In {target}">{shortId(v as string)}</a>
                        {:else}<span class="cell" title={brief(v, 600)}>{brief(v)}</span>{/if}
                      </td>
                    {/each}
                    <td class="soft time" title={exact(d._creationTime)}>{when(d._creationTime)}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
        <More list={docs} none={conditions.length ? 'No document matches the filter.' : 'This table is empty.'} />
      </section>
    {/if}
  </div>
{/if}

{#if table && openId === 'new'}<Editor {table} doc={undefined} {close} {saved} remove={async () => false} follow={to} />
{:else if table && opened}{#key opened._id}<Editor {table} doc={opened} {close} {saved} remove={(id) => remove([id])} follow={to} />{/key}
{:else if openId && other.error}<div class="lost" role="alert"><p class="error">The document can’t be opened: {other.error}</p><button class="plain" onclick={close}>Dismiss</button></div>{/if}

<style>
  .both { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 1.5rem; align-items: start; }
  nav { display: grid; position: sticky; top: 1.3rem; max-height: calc(100dvh - 2.6rem); overflow: auto; }
  nav a { display: flex; justify-content: space-between; gap: 0.6rem; padding: 0.28rem 0.5rem; text-decoration: none; color: var(--text); border-radius: var(--radius); }
  nav a > :first-child { overflow: hidden; text-overflow: ellipsis; }
  nav a:hover { background: var(--side); }
  nav a[aria-current] { background: var(--tint); font-weight: 570; }
  nav a:focus-visible { outline-offset: -2px; }
  .component { margin: 0.8rem 0.5rem 0.2rem; overflow-wrap: anywhere; }
  .pick { display: none; }
  .box { width: 1px; padding-right: 0; }
  .box input { display: block; margin-top: 0.15rem; }
  .cell { display: block; max-width: 20rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  td { white-space: nowrap; }
  tbody tr:hover { background: var(--sunk); }
  tr.on, tbody tr.on:hover { background: var(--tint); }
  .old { opacity: 0.6; }
  .chosen { background: var(--tint); padding: 0.3rem 0.8rem; border-radius: var(--radius); }
  .lost { position: fixed; inset: auto 1rem 1rem auto; background: var(--page); border: 1px solid var(--line); border-radius: var(--radius); padding: 0.6rem 0.9rem; max-width: 26rem; }
  @media (max-width: 66rem) { .both { grid-template-columns: minmax(0, 1fr); gap: 1rem; } nav { display: none; } .pick { display: grid; max-width: 22rem; } }
</style>
