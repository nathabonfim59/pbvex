<script lang="ts">
  import { samples } from '#lib/samples.ts';
  /** The code of each sample, marked while the site was built. */
  let { code }: { code: string[] } = $props();
  let at = $state(0);
  let tabs: HTMLButtonElement[] = [];
  function move(e: KeyboardEvent) {
    const last = samples.length - 1;
    const [next, before] = [at === last ? 0 : at + 1, at === 0 ? last : at - 1];
    const to = { ArrowRight: next, ArrowDown: next, ArrowLeft: before, ArrowUp: before, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    at = to;
    tabs[at]?.focus();
  }
</script>

<div class="wrap samples">
  <div class="text">
    <h2>Three files, and it’s live</h2>
    <div class="tabs" role="tablist" aria-label="An app in three files" aria-orientation="vertical" tabindex="-1" onkeydown={move}>
      {#each samples as s, i (s.name)}<button bind:this={tabs[i]} type="button" role="tab" id="tab{i}" aria-controls="sample" aria-selected={i === at} tabindex={i === at ? 0 : -1} onclick={() => (at = i)}><strong>{s.says}</strong><code>{s.name}</code></button>{/each}
    </div>
  </div>
  <p>No timer that asks again, no cache to clear and no socket to look after. Declare what a function takes and returns, and your editor knows it on the page.</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="sheet" role="tabpanel" id="sample" aria-labelledby="tab{at}" tabindex="0">
    <!-- All of them take up room, so that the page doesn't jump. -->
    {#each samples as s, i (s.name)}<div class={{ away: i !== at }} aria-hidden={i !== at}><pre class="code">{@html code[i]}</pre></div>{/each}
  </div>
</div>

<style>
  .samples { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: 2rem clamp(2rem, 5vw, 5rem); align-items: start; padding-block: clamp(4rem, 8vw, 7rem); }
  .tabs { display: grid; gap: 4px; margin-top: 2rem; }
  /* The bar at the left is the row of the table that is open. */
  button { display: grid; gap: 0.1rem; padding: 0.7rem 0 0.7rem 1.2rem; border-left: 8px solid var(--bar); text-align: left; }
  button:hover { border-color: color-mix(in srgb, var(--accent) 55%, var(--bar)); }
  button[aria-selected='true'] { border-color: var(--accent); }
  button strong { font-size: 1.05rem; line-height: 1.4; }
  button code { color: var(--soft); }
  button[aria-selected='true'] code { color: var(--accent); }
  p { color: var(--soft); max-width: 34em; }
  @media (max-width: 60rem) { p { order: 2; } }
  .samples { grid-template-rows: auto 1fr; }
  .sheet { grid-area: 1 / 2 / 3; display: grid; padding: 1.5rem 1.7rem; overflow-x: auto; background: var(--card); }
  .sheet > div { grid-area: 1 / 1; min-width: 0; }
  .away { visibility: hidden; overflow: hidden; }
  /* The whole sheet scrolls, so that it is one stop for the keyboard. */
  pre { font-size: 0.875rem; overflow: visible; }
  @media (max-width: 60rem) { .samples { grid-template: none / minmax(0, 1fr); gap: 1.5rem; } .sheet { grid-area: auto; order: 1; padding: 1.1rem 1.2rem; } pre { font-size: 0.8rem; } }
</style>
