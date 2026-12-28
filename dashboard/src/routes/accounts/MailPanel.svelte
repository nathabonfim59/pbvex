<script lang="ts">
  import { untrack } from 'svelte';
  import { api, reason, type Group, type MailKind, type Template } from '#lib/api.svelte.ts';
  import Panel from '#lib/Panel.svelte';
  import { say, sure } from '#lib/ui.svelte.ts';

  let { group, templates, close, changed }: { group: Group; templates: Record<MailKind, Template>; close: () => void; changed: () => unknown } = $props();
  const names: Record<MailKind, string> = { verification: 'Confirm the email', passwordReset: 'Reset the password', emailChange: 'Confirm a new email' };
  let kind = $state<MailKind>(untrack(() => (group.admins ? 'passwordReset' : 'verification')));
  let saved = $state.raw(untrack(() => templates));
  let subject = $state(untrack(() => templates[kind].subject));
  let body = $state(untrack(() => templates[kind].body));
  const dirty = $derived(subject !== saved[kind].subject || body !== saved[kind].body);
  let error = $state('');
  let busy = $state(false);

  const leave = () => !dirty || sure({ title: 'Drop your changes?', text: 'What you wrote here isn’t saved.', go: 'Drop them', danger: true });
  function show() { [subject, body, error] = [saved[kind].subject, saved[kind].body, '']; }
  async function pick(select: HTMLSelectElement) {
    if (await leave()) { kind = select.value as MailKind; show(); } else select.value = kind;
  }
  async function save(to: { subject: string; body: string } | null) {
    [busy, error] = [true, ''];
    try {
      saved = (await api.changeTemplate(group.name, kind, to)).templates ?? saved;
      show();
      say(to ? 'Saved.' : 'The server’s own text is back.');
      void changed();
    } catch (x) { error = reason(x); }
    busy = false;
  }
</script>

<Panel title="Emails to {group.admins ? 'administrators' : group.name}" {close} {leave}>
  <form class="stack" onsubmit={(e) => { e.preventDefault(); void save({ subject, body }); }}>
    <label>Email<select value={kind} onchange={(e) => pick(e.currentTarget)}>{#each Object.entries(names) as [k, name] (k)}<option value={k}>{name}</option>{/each}</select></label>
    <label>Subject<input required maxlength="255" bind:value={subject} /></label>
    <label>Text, in HTML<textarea class="mono" required spellcheck="false" bind:value={body}></textarea></label>
    <p class="soft small"><code>{'{TOKEN}'}</code> stands for the token of the link and must be in the text. <code>{'{APP_NAME}'}</code> and <code>{'{APP_URL}'}</code> stand for the name and address of the app.</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="spread"><button class="main" disabled={busy || !dirty}>Save</button>{#if saved[kind].custom}<button type="button" class="plain" disabled={busy} onclick={() => save(null)}>Use the server’s own text</button>{/if}</div>
  </form>
</Panel>

<style>
  textarea { field-sizing: content; min-height: 14rem; }
</style>
