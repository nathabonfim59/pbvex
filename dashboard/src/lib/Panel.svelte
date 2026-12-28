<script lang="ts">
  import type { Snippet } from 'svelte';
  /** A sheet at the side of the page. `leave` may refuse to close it. */
  let { title, close, leave, children }: { title: string; close: () => void; leave?: () => boolean | Promise<boolean>; children: Snippet } = $props();
  let dialog = $state<HTMLDialogElement>();
  $effect(() => { dialog?.showModal(); });
  async function tryClose() { if (!leave || (await leave())) close(); }
</script>

<dialog bind:this={dialog} aria-label={title} oncancel={(e) => { e.preventDefault(); void tryClose(); }} onclick={(e) => { if (e.target === dialog) void tryClose(); }}>
  <div class="inside">
    <div class="top"><h2>{title}</h2><button class="plain" onclick={tryClose}>Close</button></div>
    <div class="body">{@render children()}</div>
  </div>
</dialog>

<style>
  dialog { position: fixed; inset: 0 0 0 auto; margin: 0; height: 100dvh; max-height: none; width: min(34rem, 100vw); max-width: none; padding: 0; border: 0; border-left: 1px solid var(--line); background: var(--page); color: inherit; }
  dialog::backdrop { background: rgb(0 0 0 / 0.35); }
  .inside { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100%; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.7rem 1.2rem; border-bottom: 1px solid var(--line); background: var(--side); }
  .top h2 { overflow-wrap: anywhere; min-width: 0; }
  .body { overflow: auto; padding: 1.1rem 1.2rem 0; }
</style>
