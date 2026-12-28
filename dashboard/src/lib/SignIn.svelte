<script lang="ts">
  import { forgot, reason, session, signIn, signInWithCode } from '#lib/api.svelte.ts';

  let mode = $state<'in' | 'code' | 'forgot'>('in');
  let email = $state('');
  let password = $state('');
  let code = $state('');
  let stay = $state(false);
  let step: { mfaId: string; otpId: string } | undefined;
  let error = $state('');
  let told = $state('');
  let busy = $state(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    [busy, error, told] = [true, '', ''];
    try {
      if (mode === 'forgot') {
        await forgot(email);
        told = 'If there is such an administrator and this server can send email, a link is on its way.';
      } else if (mode === 'code') await signInWithCode(step!, code.trim());
      else {
        step = await signIn(email, password, stay);
        password = '';
        if (step) mode = 'code';
      }
    } catch (x) { error = reason(x); }
    busy = false;
  }
  const go = (to: typeof mode) => { mode = to; error = told = code = ''; };
</script>

<svelte:head><title>Sign in · PBVex</title></svelte:head>
<main>
  <form class="stack" onsubmit={submit}>
    <p class="brand">PBVex</p>
    <div class="stack tight">
      <h1>{mode === 'forgot' ? 'Reset your password' : mode === 'code' ? 'Enter the code' : 'Administrator sign-in'}</h1>
      {#if mode === 'code'}<p class="soft">We sent it to {email}.</p>{/if}
      {#if session.ended && mode === 'in' && !error}<p class="soft">Your session ended. Sign in again.</p>{/if}
    </div>
    {#if mode === 'code'}
      <label>Code<input inputmode="numeric" autocomplete="one-time-code" required bind:value={code} /></label>
    {:else}
      <label>Email<input type="email" autocomplete="username" required bind:value={email} /></label>
      {#if mode === 'in'}
        <label>Password<input type="password" autocomplete="current-password" required bind:value={password} /></label>
        <label class="check"><input type="checkbox" bind:checked={stay} />Stay signed in on this device</label>
      {/if}
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if told}<p role="status">{told}</p>{/if}
    <div class="spread">
      <button class="main" disabled={busy}>{mode === 'forgot' ? 'Send the link' : 'Sign in'}</button>
      {#if mode === 'in'}<button type="button" class="plain" onclick={() => go('forgot')}>Forgot password</button>
      {:else}<button type="button" class="plain" onclick={() => go('in')}>Back</button>{/if}
    </div>
    {#if mode === 'in'}
      <p class="soft small hint">No administrator yet? Make one where the server runs:<code>pbvex superuser create you@example.com -</code></p>
    {/if}
  </form>
</main>

<style>
  main { min-height: 100dvh; display: grid; place-items: center; padding: 1.5rem 1rem; background: var(--side); }
  form { width: min(23rem, 100%); background: var(--page); border: 1px solid var(--line); border-top: 3px solid var(--accent); border-radius: var(--radius); padding: 1.5rem; }
  .brand { font-weight: 680; color: var(--accent); }
  .hint { border-top: 1px solid var(--line); padding-top: 0.9rem; }
  .hint code { display: block; white-space: normal; margin-top: 0.3rem; color: var(--text); overflow-wrap: anywhere; }
</style>
