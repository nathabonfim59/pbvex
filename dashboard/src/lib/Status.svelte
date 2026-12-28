<script lang="ts">
  let { state }: { state: string } = $props();
  const tones: Record<string, string> = {
    completed: 'good', ok: 'good', active: 'good', running: 'busy', pending: 'busy', warn: 'busy', failed: 'bad', error: 'bad', canceled: 'off', info: 'off', debug: 'off',
  };
</script>

<span class={tones[state] ?? 'bad'}><i aria-hidden="true"></i>{state.replace(/_/g, ' ')}</span>

<style>
  span { display: inline-flex; align-items: baseline; gap: 0.4rem; white-space: nowrap; font-weight: 530; }
  i { width: 0.45rem; height: 0.45rem; background: currentColor; flex: none; translate: 0 -0.06rem; }
  .good { color: var(--good); }
  .busy { color: var(--busy); }
  .bad { color: var(--bad); }
  .off { color: var(--soft); }
</style>
