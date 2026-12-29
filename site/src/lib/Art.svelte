<script lang="ts">
  /** What a card says, drawn with bars. Each says no more than the text beside it, but one sees it at once. */
  let { name }: { name: 'transaction' | 'deploy' | 'later' | 'images' | 'accounts' | 'database' } = $props();
</script>

<div class="art {name}" aria-hidden="true">
  {#if name === 'transaction'}
    <b>It returns</b><i class="on">insert</i><i class="on">patch</i><i class="on">delete</i>
    <b>It throws</b><i class="no">insert</i><i class="no">patch</i><i class="no">throw</i>
  {:else if name === 'deploy'}
    <b>deploy</b><i>1</i><i>2</i><i class="on">3<span>active</span></i><i class="no">4<span>doesn’t fit the data</span></i>
    <b>rollback</b><i>1</i><i class="on">2<span>active</span></i><i>3</i>
  {:else if name === 'later'}
    <i class="on">now</i><i style="--at: 24%">in 15 minutes</i><i style="--at: 62%">Mondays at 9:00</i>
  {:else if name === 'images'}
    <i class="on">original</i><i>320×240</i><i>96×96</i>
  {:else if name === 'accounts'}
    <i>Password</i><i>Code by email</i><i class="on">Signed in</i>
  {:else}
    <i class="on">PBVex and SQLite<span>one machine</span></i>
    <i>PBVex</i><i>PBVex</i><i>PBVex</i><i class="on">Postgres<span>shared by all of them</span></i>
  {/if}
</div>

<style>
  .art { display: grid; gap: 4px; font-size: 0.86rem; font-weight: 600; line-height: 1.35; }
  b { font-weight: 600; align-self: center; }
  .deploy b { font: 550 0.86rem var(--mono); }
  i { display: flex; flex-wrap: wrap; align-content: center; gap: 0 0.7rem; min-width: 0; min-height: 3.4rem; padding: 0.5rem 0.8rem; font-style: normal; background: var(--bar); }
  i span { font-weight: 450; }
  .on { background: var(--accent); color: var(--on-accent); }
  .no { background: none; outline: 1px dashed var(--soft); outline-offset: -1px; color: var(--soft); }
  .transaction { grid-template-columns: 5rem repeat(3, minmax(0, 1fr)); }
  .deploy { grid-template-columns: 4.6rem repeat(3, minmax(0, 1fr)) minmax(0, 1.7fr); }
  .later { grid-template-columns: minmax(0, 1fr); }
  .later i { margin-left: var(--at, 0); min-height: 2.7rem; }
  .later i:first-child { width: 6.5rem; }
  .images { grid-template-columns: 9.5rem 7rem 5.4rem; align-items: end; }
  .images i:nth-child(1) { min-height: 8rem; }
  .images i:nth-child(2) { min-height: 5.4rem; }
  .images i:nth-child(3) { min-height: 3.6rem; }
  .accounts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .accounts .on { grid-column: 1 / -1; }
  @media (max-width: 40rem) { .art { font-size: 0.8rem; } i { padding-inline: 0.55rem; } .deploy { grid-template-columns: repeat(3, minmax(0, 1fr)); } .deploy :is(b, .no) { grid-column: 1 / -1; } .deploy .no + b { margin-top: 0.7rem; } .images { grid-template-columns: minmax(0, 8fr) minmax(0, 6.4fr) minmax(0, 5.2fr); } }
  .database { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .database .on { grid-column: 1 / -1; }
  .database .on:first-child { margin-bottom: 0.9rem; }
</style>
