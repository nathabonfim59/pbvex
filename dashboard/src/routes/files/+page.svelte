<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, type StoredFile } from '#lib/api.svelte.ts';
  import { bytes, exact, many, when } from '#lib/format.ts';
  import { pages } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import { asked, link } from '#lib/ui.svelte.ts';
  import FilePanel from './FilePanel.svelte';

  const q = $derived(asked(page.url));
  const search = $derived(q.get('search') ?? '');
  const type = $derived(q.get('type') ?? '');
  const files = pages<StoredFile, { total: number; totalBytes: number }>(async (cursor) => { const r = await api.files({ search, type, limit: 50, cursor }); return { items: r.files, next: r.nextCursor, rest: r }; });
  const open = $derived(files.items.find((f) => f.storageId === q.get('id')));
  const go = (more: Record<string, string>) => goto(link('/files', { search, type, ...more }), { reset: false, replace: !('id' in more) });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const find = (text: string) => { clearTimeout(timer); timer = setTimeout(() => go({ search: text.trim() }), 300); };
</script>

<svelte:head><title>Files · PBVex</title></svelte:head>

<div class="stack">
  <div class="spread"><h1>Files</h1>{#if files.rest}<span class="soft number">{many(files.rest.total, 'file')}, {bytes(files.rest.totalBytes)}</span>{/if}</div>
  {#if !files.missing}
    <div class="row">
      <input class="search" type="search" placeholder="Find by name or id" aria-label="Find by name or id" value={search} oninput={(e) => find(e.currentTarget.value)} />
      <select class="fit" aria-label="Type" value={type} onchange={(e) => go({ type: e.currentTarget.value })}><option value="">Every type</option><option value="image/">Images</option><option value="video/">Videos</option><option value="audio/">Sound</option><option value="text/">Text</option><option value="application/">Documents and others</option></select>
    </div>
  {/if}
  <Problem from={files} what="files" />
  {#if files.items.length}
    <div class="scroll"><table>
      <thead><tr><th>Name</th><th>Type</th><th class="end">Size</th><th>Stored</th></tr></thead>
      <tbody>
        {#each files.items as f (f.storageId)}
          <tr><td class="break"><a data-sveltekit-reset="false" href={link('/files', { search, type, id: f.storageId })}>{f.filename || f.storageId}</a></td><td class="soft">{f.contentType}{f.width ? `, ${f.width}×${f.height}` : ''}</td><td class="end number nowrap">{bytes(f.size)}</td><td class="soft nowrap" title={exact(f.createdAt)}>{when(f.createdAt)}</td></tr>
        {/each}
      </tbody>
    </table></div>
  {/if}
  {#if !files.missing}<More list={files} none={search || type ? 'No file matches.' : 'Nothing is stored yet.'} />{/if}
</div>

{#if open}{#key open.storageId}<FilePanel file={open} close={() => go({ id: '' })} gone={() => { files.items = files.items.filter((f) => f !== open); void go({ id: '' }); void files.reload(); }} />{/key}{/if}

<style>
  .search { width: 18rem; }
  .nowrap { white-space: nowrap; }
</style>
