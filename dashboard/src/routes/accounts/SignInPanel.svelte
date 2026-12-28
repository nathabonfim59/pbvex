<script lang="ts">
  import { untrack } from 'svelte';
  import { api, reason, type Group, type GroupSettings, type Provider } from '#lib/api.svelte.ts';
  import { load } from '#lib/load.svelte.ts';
  import Panel from '#lib/Panel.svelte';
  import { copy, say, sure } from '#lib/ui.svelte.ts';

  let { group, settings, close, changed }: { group: Group; settings: GroupSettings; close: () => void; changed: () => unknown } = $props();
  const NAMES: Record<string, string> = { google: 'Google', github: 'GitHub', discord: 'Discord', microsoft: 'Microsoft', oidc: 'OpenID Connect', oidc2: 'OpenID Connect, second', oidc3: 'OpenID Connect, third' };
  const URLS = [['authURL', 'Address to sign in at'], ['tokenURL', 'Address for tokens'], ['userInfoURL', 'Address for user data']] as const;
  const before = untrack(() => $state.snapshot(settings));
  const start = () => ({ ...structuredClone(before), oauth2: { enabled: before.oauth2.enabled, providers: before.oauth2.providers.map((p) => ({ ...p, clientSecret: '' })) } });
  let form = $state(start());
  let error = $state('');
  let busy = $state(false);
  // Only the parts that were changed are sent, so that nobody else's change to another part is undone.
  const change = $derived.by(() => {
    const was = start();
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    const out: Record<string, unknown> = {};
    for (const part of ['signUp', 'selfDelete', 'password', 'otp', 'mfa'] as const) if (!same(form[part], was[part])) out[part] = form[part];
    if (!same(form.oauth2, was.oauth2)) out.oauth2 = { enabled: form.oauth2.enabled, providers: form.oauth2.providers.map(({ hasSecret: _, clientSecret, ...p }) => ({ ...p, ...(clientSecret ? { clientSecret } : {}) })) };
    return out as Partial<GroupSettings>;
  });
  const dirty = $derived(Object.keys(change).length > 0);
  const ways = $derived([form.password.enabled, form.otp.enabled, form.oauth2.enabled].filter(Boolean).length);
  const free = $derived(Object.keys(NAMES).filter((n) => !form.oauth2.providers.some((p) => p.name === n)));
  const server = load(() => api.settings());
  const noMail = $derived(server.data?.mail?.configured === false);
  const redirect = $derived(`${(server.data?.appUrl || location.origin).replace(/\/$/, '')}/api/oauth2-redirect`);

  function add(select: HTMLSelectElement) {
    if (select.value) form.oauth2.providers.push({ name: select.value, clientId: '', displayName: '', hasSecret: false, authURL: '', tokenURL: '', userInfoURL: '', clientSecret: '' });
    select.value = '';
  }
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (group.admins && form.mfa.enabled && !before.mfa.enabled && !(await sure({ title: 'Ask administrators for a second step?', text: 'If the emails with the codes don’t arrive, nobody can sign in here. “pbvex superuser password-only”, run on the server, turns the second step off again.', go: 'Turn it on' }))) return;
    [busy, error] = [true, ''];
    try {
      await api.changeSettings(group.name, change);
      say('Saved.');
      void changed();
      close();
    } catch (x) { error = reason(x); }
    busy = false;
  }
  const leave = () => !dirty || sure({ title: 'Drop your changes?', text: 'What you changed here isn’t saved.', go: 'Drop them', danger: true });
  const secretFor = (p: Provider & { clientSecret: string }) => p.hasSecret && before.oauth2.providers.find((x) => x.name === p.name)?.tokenURL === p.tokenURL;
</script>

<Panel title="Sign-in of {group.admins ? 'administrators' : group.name}" {close} {leave}>
  <form class="stack" onsubmit={save}>
    {#if !group.admins}
      <fieldset>
        <legend>New accounts</legend>
        <label class="check"><input type="checkbox" checked={form.signUp === 'open'} onchange={(e) => (form.signUp = e.currentTarget.checked ? 'open' : 'closed')} />Anybody can create an account</label>
        <p class="soft small">{form.signUp === 'open' ? 'Whoever reaches this server can sign up.' : 'Only administrators add accounts, on this page.'}</p>
      </fieldset>
      <fieldset>
        <legend>Leaving</legend>
        <label class="check"><input type="checkbox" bind:checked={form.selfDelete} />People can delete their own account</label>
        <p class="soft small">{form.selfDelete ? 'What your app stores about them stays.' : 'Only administrators delete accounts, on this page.'}</p>
      </fieldset>
    {/if}

    <fieldset>
      <legend>Ways to sign in</legend>
      <label class="check"><input type="checkbox" disabled={group.admins && form.password.enabled} bind:checked={form.password.enabled} />Email and password</label>
      {#if group.admins}<p class="soft small">Administrators always need this one.</p>{/if}
      <label class="check"><input type="checkbox" bind:checked={form.otp.enabled} />Code by email</label>
      {#if form.otp.enabled}
        <div class="two">
          <label>Digits<input type="number" required min="6" max="32" bind:value={form.otp.length} /></label>
          <label>Valid for, in seconds<input type="number" required min="10" max="86400" bind:value={form.otp.duration} /></label>
        </div>
        {#if noMail}<p class="error small">This server has no mail server, so no code arrives. <a href="#/settings">Settings</a></p>{/if}
      {/if}
      {#if !group.admins}
        <label class="check"><input type="checkbox" bind:checked={form.oauth2.enabled} />Account at another site</label>
        {#if form.oauth2.enabled}
          <div class="stack sites">
            <p class="soft small">Register your app at the site, with this address to come back to: <code class="wrap">{redirect}</code> <button type="button" class="plain small" onclick={() => copy(redirect)}>Copy</button></p>
            {#each form.oauth2.providers as p, i (p.name)}
              <div class="stack site" role="group" aria-label={NAMES[p.name] ?? p.name}>
                <div class="spread"><strong>{NAMES[p.name] ?? p.name}</strong><button type="button" class="plain danger" onclick={() => form.oauth2.providers.splice(i, 1)}>Remove</button></div>
                <label>Client id<input required maxlength="512" autocomplete="off" spellcheck="false" bind:value={p.clientId} /></label>
                <label>Client secret<input type="password" autocomplete="new-password" required={!secretFor(p)} placeholder={secretFor(p) ? 'Stored. Type to replace it' : ''} bind:value={p.clientSecret} /></label>
                {#if p.name.startsWith('oidc')}
                  <label>Name on the button<input maxlength="100" autocomplete="off" bind:value={p.displayName} /></label>
                  {#each URLS as [key, name] (key)}<label>{name}<input type="url" required autocomplete="off" placeholder="https://" bind:value={p[key]} /></label>{/each}
                {/if}
              </div>
            {/each}
            {#if free.length}<select aria-label="Add a site" onchange={(e) => add(e.currentTarget)}><option value="">Add a site…</option>{#each free as n (n)}<option value={n}>{NAMES[n]}</option>{/each}</select>{/if}
          </div>
        {/if}
      {/if}
    </fieldset>

    <fieldset>
      <legend>Second step</legend>
      <label class="check"><input type="checkbox" disabled={!form.mfa.enabled && ways < 2} bind:checked={form.mfa.enabled} />Ask for two of these ways</label>
      {#if ways < 2}<p class="soft small">{group.admins ? 'Needs the code by email.' : 'Needs two ways to sign in.'}</p>{/if}
      {#if form.mfa.enabled}<label class="half">Time for the second one, in seconds<input type="number" required min="10" max="86400" bind:value={form.mfa.duration} /></label>{/if}
    </fieldset>

    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="end"><button class="main" disabled={busy || !dirty}>Save</button></div>
  </form>
</Panel>

<style>
  form { gap: 1.6rem; padding-bottom: 1.5rem; }
  fieldset { border: 0; border-top: 1px solid var(--line); padding: 0.8rem 0 0; margin: 0; display: grid; gap: 0.6rem; min-width: 0; grid-template-columns: minmax(0, 1fr); }
  legend { font-weight: 620; padding: 0 0.6rem 0 0; }
  fieldset > p, .two, .half, .sites { margin-left: 1.5rem; }
  fieldset > p { margin-top: -0.4rem; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; align-items: end; margin-bottom: 0.4rem; }
  .half { max-width: 16rem; }
  .site { gap: 0.7rem; border: 1px solid var(--line); border-radius: var(--radius); padding: 0.6rem 0.8rem 0.9rem; }
  .wrap { white-space: normal; overflow-wrap: anywhere; color: var(--text); }
  .sites button.small { min-height: 0; padding-block: 0; }
</style>
