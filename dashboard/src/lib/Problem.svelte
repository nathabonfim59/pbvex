<script lang="ts">
  /** Why something couldn't be loaded. */
  let { from, what }: { from: { error: string; missing: boolean; reload: () => unknown }; what: string } = $props();
</script>

{#if from.missing}<p class="soft">This server can’t show {what} yet. A newer version may.</p>
{:else if from.error}<p class="error" role="alert">{from.error} <button class="plain" onclick={() => from.reload()}>Try again</button></p>{/if}
