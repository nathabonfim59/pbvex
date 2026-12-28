<script lang="ts">
  import { reply, ui } from '#lib/ui.svelte.ts';
  let dialog = $state<HTMLDialogElement>();
  let said = $state<HTMLElement>();
  $effect(() => { if (ui.question) dialog?.showModal(); else dialog?.close(); });
  // Shown again for each message, which puts it above a dialog that opened meanwhile.
  $effect(() => { if (!said) return; if (said.matches(':popover-open')) said.hidePopover(); if (ui.said) said.showPopover(); });
</script>

<dialog bind:this={dialog} aria-labelledby="question" onclose={() => { if (ui.question) reply(false); }}>
  {#if ui.question}
    <div class="stack">
      <div class="stack tight"><h2 id="question">{ui.question.title}</h2><p class="soft">{ui.question.text}</p></div>
      <div class="row">
        <button class={ui.question.danger ? 'fatal' : 'main'} onclick={() => reply(true)}>{ui.question.go}</button>
        <button onclick={() => reply(false)}>Cancel</button>
      </div>
    </div>
  {/if}
</dialog>
<div bind:this={said} popover="manual" class={['said', { bad: ui.bad }]} role="status">{#if ui.said}<p>{ui.said} <button class="plain" aria-label="Dismiss" onclick={() => (ui.said = '')}>×</button></p>{/if}</div>

<style>
  dialog { border: 1px solid var(--line); border-radius: 6px; background: var(--page); color: inherit; padding: 1.2rem; width: min(27rem, calc(100vw - 2rem)); }
  dialog::backdrop { background: rgb(0 0 0 / 0.45); }
  .fatal { background: var(--bad); color: light-dark(#fff, #2b0b08); border-color: transparent; }
  .said { position: fixed; inset: auto 1rem 1rem auto; border: 0; padding: 0; margin: 0; background: none; max-width: min(28rem, calc(100vw - 2rem)); }
  .said p { background: var(--text); color: var(--page); padding: 0.45rem 0.5rem 0.45rem 0.9rem; border-radius: var(--radius); display: flex; gap: 0.6rem; align-items: center; justify-content: space-between; overflow-wrap: anywhere; }
  .said.bad p { background: light-dark(#8c1d17, #f0938c); }
  .said button { color: inherit; min-height: 1.6rem; font-size: 1.1rem; }
</style>
