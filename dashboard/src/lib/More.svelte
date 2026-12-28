<script lang="ts">
  /** What stands under a list that comes in pages. */
  let { list, none }: { list: { items: unknown[]; hasMore: boolean; loading: boolean; error: string; more: () => unknown }; none: string } = $props();
</script>

{#if list.hasMore}<div class="row"><button disabled={list.loading} onclick={() => list.more()}>{list.loading ? 'Loading…' : 'Show more'}</button><span class="soft small number">{list.items.length} shown</span></div>
{:else if list.items.length === 0 && !list.error}<p class="soft">{list.loading ? 'Loading…' : none}</p>{/if}
