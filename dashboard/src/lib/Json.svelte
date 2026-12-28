<script lang="ts">
  import { copy } from '#lib/ui.svelte.ts';
  import type { Wire } from '#lib/values.ts';
  let { value, name }: { value: Wire | undefined; name: string } = $props();
  const text = $derived(JSON.stringify(value ?? null, null, 2));
</script>

<div class="stack tight">
  <div class="spread"><h2>{name}</h2><button type="button" class="plain small" onclick={() => copy(text)}>Copy</button></div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <pre tabindex="0" aria-label={name}>{text}</pre>
</div>
