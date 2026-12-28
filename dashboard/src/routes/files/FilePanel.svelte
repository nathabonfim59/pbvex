<script lang="ts">
  import { api, type StoredFile } from '#lib/api.svelte.ts';
  import { bytes, exact } from '#lib/format.ts';
  import { load } from '#lib/load.svelte.ts';
  import Panel from '#lib/Panel.svelte';
  import { act, copy, sure } from '#lib/ui.svelte.ts';

  let { file, close, gone }: { file: StoredFile; close: () => void; gone: () => void } = $props();
  const link = load(async () => { const r = await api.fileLink(file.storageId); return { ...r, href: r.path ?? r.url ?? '' }; });
  // Whoever stored a file is written as `issuer:group:account`.
  const by = $derived(file.createdBy?.split(':').at(-1));
  async function remove() {
    if (!(await sure({ title: 'Delete this file?', text: 'There is no way to get it back. Documents that use it keep its id, and lead to nothing.', go: 'Delete', danger: true }))) return;
    if (await act(() => api.deleteFile(file.storageId), 'Deleted.')) gone();
  }
</script>

<Panel title={file.filename || 'File'} {close}>
  <div class="stack inside">
    {#if file.contentType.startsWith('image/') && link.data}<img src={link.data.href} alt="" width={file.width} height={file.height} />{/if}
    <div class="spread">
      <div class="row">
        {#if link.data}<a class="button" href={link.data.href} target="_blank" rel="noopener">Open</a><a class="button" href={link.data.href} download={file.filename || file.storageId}>Download</a>
        {:else if link.error}<p class="error small" role="alert">There is no link to it: {link.error}</p>{/if}
      </div>
      <button class="plain danger" onclick={remove}>Delete</button>
    </div>
    <dl class="facts">
      <dt>Id</dt><dd class="mono">{file.storageId} <button class="plain small" onclick={() => copy(file.storageId)}>Copy</button></dd>
      <dt>Type</dt><dd>{file.contentType}</dd>
      <dt>Size</dt><dd>{bytes(file.size)}{file.width ? `, ${file.width} × ${file.height}` : ''}</dd>
      <dt>Stored</dt><dd class="mono">{exact(file.createdAt)}</dd>
      <dt>Stored by</dt><dd class="mono">{by || 'nobody who was signed in'}</dd>
      {#if file.thumbs?.length}<dt>Smaller versions</dt><dd class="mono">{file.thumbs.join(', ')}</dd>{/if}
      <dt>SHA-256</dt><dd class="mono">{file.sha256}</dd>
    </dl>
  </div>
</Panel>

<style>
  .inside { padding-bottom: 1.5rem; }
  .inside :global(dl) { grid-template-columns: 8rem minmax(0, 1fr); }
  img { max-width: 100%; max-height: 20rem; width: auto; height: auto; object-fit: contain; border: 1px solid var(--line); border-radius: var(--radius); background: var(--sunk); justify-self: start; }
  .facts button { min-height: 0; padding-block: 0; }
</style>
