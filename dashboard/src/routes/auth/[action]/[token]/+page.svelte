<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { claims, confirm, hasPassword, reason } from '#lib/api.svelte.ts';

  // The addresses are those of the emails that the server sends.
  const kinds = { 'confirm-verification': 'verification', 'confirm-password-reset': 'password-reset', 'confirm-email-change': 'email-change' } as const;
  const kind = $derived(kinds[page.params.action as keyof typeof kinds]);
  const token = $derived(page.params.token ?? '');
  const told = $derived(claims(token));

  let password = $state('');
  let again = $state('');
  let error = $state('');
  let done = $state(false);
  let busy = $state(false);
  // Whether an address is confirmed with the password. Unknown until the server said how people sign in.
  let asks = $state<boolean>();

  async function go(e?: SubmitEvent) {
    e?.preventDefault();
    error = '';
    if (kind === 'password-reset' && password !== again) { error = 'The two passwords aren’t the same.'; return; }
    busy = true;
    try {
      await confirm(kind, token, kind === 'password-reset' ? { password, passwordConfirm: again } : kind === 'email-change' || asks ? { password } : {});
      done = true;
    } catch (x) { error = reason(x).replace(/^token: /, ''); }
    busy = false;
  }
  // Whoever opens the link may not be who signed up with the address, so it never confirms by itself.
  onMount(async () => { if (kind === 'verification') asks = await hasPassword(token); });
  const title = $derived(kind === 'verification' ? 'Confirm your email' : kind === 'password-reset' ? 'Choose a new password' : kind === 'email-change' ? 'Confirm your new email' : 'Page not found');
</script>

<svelte:head><title>{title}</title></svelte:head>
<main>
  <form class="stack" onsubmit={go}>
    <h1>{title}</h1>
    {#if !kind}<p class="soft">Check that you opened the whole link.</p>
    {:else if done}
      <p role="status">{kind === 'verification' ? 'Your email is confirmed.' : kind === 'password-reset' ? 'Your password is changed. Sign in with the new one.' : 'Your email is changed. Sign in with the new one.'} You can close this page.</p>
    {:else}
      {#if kind === 'verification' && asks === undefined}<p class="soft">One moment…</p>
      {:else if kind === 'verification'}
        <p>Confirm that {#if told.email}<strong class="break">{told.email}</strong>{:else}this address{/if} belongs to your account. If you didn’t create an account here, close this page: somebody else used your address.</p>
        {#if asks}<label>Password<input type="password" autocomplete="current-password" required bind:value={password} /><span class="soft small">If your account has none, reset the password in the app. That confirms the address too.</span></label>{/if}
      {/if}
      {#if kind === 'password-reset'}
        <input type="email" autocomplete="username" value={told.email ?? ''} hidden readonly />
        <label>New password<input type="password" autocomplete="new-password" minlength="8" maxlength="71" required bind:value={password} /><span class="soft small">At least 8 characters.</span></label>
        <label>The same again<input type="password" autocomplete="new-password" required bind:value={again} /></label>
      {:else if kind === 'email-change'}
        <p>Your account will use {#if told.newEmail}<strong class="break">{told.newEmail}</strong>{:else}the new address{/if}. Enter your password to confirm.</p>
        <label>Password<input type="password" autocomplete="current-password" required bind:value={password} /></label>
      {/if}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      {#if kind !== 'verification' || asks !== undefined}<div><button class="main" disabled={busy}>{kind === 'password-reset' ? 'Change password' : 'Confirm'}</button></div>{/if}
    {/if}
  </form>
</main>

<style>
  main { min-height: 100dvh; display: grid; place-items: center; padding: 1.5rem 1rem; background: var(--side); }
  form { width: min(23rem, 100%); background: var(--page); border: 1px solid var(--line); border-radius: var(--radius); padding: 1.5rem; }
</style>
