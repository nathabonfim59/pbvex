<script lang="ts">
  import { untrack } from 'svelte';
  import { api, reason, session, signOut, type Account, type Group } from '#lib/api.svelte.ts';
  import { exact } from '#lib/format.ts';
  import Panel from '#lib/Panel.svelte';
  import { act, copy, say, sure } from '#lib/ui.svelte.ts';
  import type { Wire } from '#lib/values.ts';

  /** `account` is the account to change, or nothing for a new one. */
  let { group, account, close, changed }: { group: Group; account: Account | undefined; close: () => void; changed: (a?: Account) => void } = $props();
  const before = untrack(() => account);
  // Only plain fields have an input here. The rest is shown.
  const plain = untrack(() => group.fields.filter((f) => ['text', 'email', 'url', 'bool', 'number', 'date', 'editor'].includes(f.type)));
  const others = untrack(() => group.fields.filter((f) => !plain.includes(f) && before?.[f.name] !== undefined));
  const start = () => ({ email: before?.email ?? '', verified: before?.verified ?? false, password: '', more: Object.fromEntries(plain.map((f) => [f.name, f.type === 'bool' ? !!before?.[f.name] : String(before?.[f.name] ?? '')])) as Record<string, string | boolean> });
  let form = $state(start());
  const first = JSON.stringify(start());
  const dirty = $derived(JSON.stringify(form) !== first);
  let error = $state('');
  let busy = $state(false);
  const self = $derived(before?.id === session.id);

  async function save(e: SubmitEvent) {
    e.preventDefault();
    [busy, error] = [true, ''];
    try {
      const body: Record<string, Wire> = {};
      const was = start();
      if (form.email !== was.email || !before) body.email = form.email;
      if (form.verified !== was.verified) body.verified = form.verified;
      if (form.password) body.password = body.passwordConfirm = form.password;
      for (const f of plain) if (form.more[f.name] !== was.more[f.name]) body[f.name] = f.type === 'number' ? Number(form.more[f.name]) : form.more[f.name]!;
      if (before) {
        const now = await api.changeAccount(group.name, before.id, body);
        if (self && form.password) { say('Your password is changed. Sign in with the new one.'); close(); signOut(); return; }
        changed(now);
        say('Saved.');
      } else { await api.addAccount(group.name, body); changed(); say('Added.'); }
      close();
    } catch (x) { error = reason(x); }
    busy = false;
  }
  async function remove() {
    if (!before || !(await sure({ title: `Delete ${before.email || 'this account'}?`, text: 'There is no way to get the account back. Documents that belong to it stay.', go: 'Delete', danger: true }))) return;
    if (await act(() => api.deleteAccount(group.name, before.id), 'Deleted.')) { close(); if (self) signOut(); else changed(); }
  }
  async function endSessions() {
    if (!before || !(await sure({ title: 'Sign out everywhere?', text: `${self ? 'You have' : `${before.email || 'This account'} has`} to sign in again on every device.`, go: 'Sign out' }))) return;
    if (await act(() => api.endSessions(group.name, before.id), 'Signed out everywhere.') && self) { close(); signOut(); }
  }
  const leave = () => !dirty || sure({ title: 'Close without saving?', text: 'What you changed here is lost.', go: 'Close', danger: true });
</script>

<Panel title={before ? before.email || 'Account' : group.admins ? 'New administrator' : `New account in ${group.name}`} {close} {leave}>
  <div class="stack inside">
    <form class="stack" onsubmit={save}>
      <label>Email<input type="email" autocomplete="off" required={group.signIn.password || !before} bind:value={form.email} /></label>
      {#if !group.admins}<label class="check"><input type="checkbox" bind:checked={form.verified} />The email is confirmed</label>{/if}
      {#each plain as f (f.name)}
        {#if f.type === 'bool'}<label class="check"><input type="checkbox" checked={!!form.more[f.name]} onchange={(e) => (form.more[f.name] = e.currentTarget.checked)} />{f.name}</label>
        {:else}<label>{f.name}<input required={f.required} inputmode={f.type === 'number' ? 'decimal' : undefined} autocomplete="off" value={form.more[f.name]} oninput={(e) => (form.more[f.name] = e.currentTarget.value)} /></label>{/if}
      {/each}
      <label>{before ? 'New password' : 'Password'}<input type="password" autocomplete="new-password" minlength="8" maxlength="71" required={!before} bind:value={form.password} /><span class="soft small">{before ? 'Leave it empty to keep the password. A new one signs the account out everywhere.' : 'At least 8 characters.'}</span></label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="spread"><button class="main" disabled={busy || !dirty}>{before ? 'Save changes' : 'Add'}</button>{#if before}<button type="button" class="plain danger" onclick={remove}>Delete</button>{/if}</div>
    </form>
    {#if before}
      <dl class="facts">
        <dt>Id</dt><dd class="mono">{before.id} <button class="plain small" onclick={() => copy(before.id)}>Copy</button></dd>
        <dt>Created</dt><dd class="mono">{exact(before.created)}</dd>
        <dt>Changed</dt><dd class="mono">{exact(before.updated)}</dd>
        {#each others as f (f.name)}<dt>{f.name}</dt><dd class="mono">{JSON.stringify(before[f.name])}</dd>{/each}
      </dl>
      <div class="row">
        {#if before.email && !group.admins && !before.verified}<button onclick={() => act(() => api.mail(group.name, 'verification', before.email!), 'Asked the server to send the email.')}>Send confirmation email</button>{/if}
        {#if before.email && group.signIn.password}<button onclick={() => act(() => api.mail(group.name, 'password-reset', before.email!), 'Asked the server to send the email.')}>Send password reset</button>{/if}
        <button onclick={endSessions}>Sign out everywhere</button>
      </div>
      <p class="soft small">An account gets at most one email of a kind in two minutes. If mail isn’t set up, the server only writes that to its log.</p>
    {/if}
  </div>
</Panel>

<style>
  .inside { padding-bottom: 1.5rem; gap: 1.5rem; }
  .facts { grid-template-columns: 7rem minmax(0, 1fr); }
  .facts button { min-height: 0; padding-block: 0; }
</style>
