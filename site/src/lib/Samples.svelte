<script lang="ts">
  import { mark, samples } from '#lib/code.ts';
  let at = $state(0);
  let tabs: HTMLButtonElement[] = [];
  function move(e: KeyboardEvent) {
    const last = samples.length - 1;
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    at = to;
    tabs[at]?.focus();
  }
</script>

<div class="samples">
  <div class="tabs" role="tablist" aria-label="An app in three files" tabindex="-1" onkeydown={move}>
    {#each samples as s, i (s.name)}<button bind:this={tabs[i]} role="tab" id="tab{i}" aria-controls="sample" aria-selected={i === at} tabindex={i === at ? 0 : -1} onclick={() => (at = i)}>{s.name}</button>{/each}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="sheet" role="tabpanel" id="sample" aria-labelledby="tab{at}" tabindex="0">
    <!-- All of them take up room, so that the page doesn't jump. -->
    {#each samples as s, i (s.name)}<div class={{ away: i !== at }} aria-hidden={i !== at}><p>{s.says}</p><pre><!-- eslint-disable-line -->{@html mark(s.code)}</pre></div>{/each}
  </div>
</div>

<style>
  .samples { background: light-dark(#ffffff, #0f141c); color: light-dark(#181c22, #e6e9ee); min-width: 0; }
  .tabs { display: flex; overflow-x: auto; background: light-dark(#e4ebf7, #1b2536); }
  button { font: 500 0.84rem var(--mono); color: light-dark(#44546e, #a4b2c9); background: none; border: 0; padding: 0.75rem 1rem; cursor: pointer; white-space: nowrap; }
  button[aria-selected='true'] { background: light-dark(#ffffff, #0f141c); color: inherit; }
  button:focus-visible, .sheet:focus-visible { outline-offset: -3px; outline-color: var(--accent); }
  @media (forced-colors: active) { button[aria-selected='true'] { text-decoration: underline; } }
  .sheet { display: grid; padding: 1.2rem 1.3rem 1.4rem; overflow-x: auto; }
  .sheet > div { grid-area: 1 / 1; min-width: 0; }
  .away { visibility: hidden; overflow: hidden; }
  p { font-weight: 600; margin-bottom: 0.7rem; }
  /* The whole sheet scrolls, so that it is one stop for the keyboard. */
  pre { font-size: 0.8rem; overflow: visible; }
  pre :global(.c) { color: light-dark(#66717f, #8a95a5); }
  pre :global(.s) { color: light-dark(#1f7a4d, #7fcfa3); }
  pre :global(.k) { color: light-dark(#234e96, #8fb5f2); }
</style>
