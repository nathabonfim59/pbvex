<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { api, session, type Account } from '#lib/api.svelte.ts';
  import { count, exact, when } from '#lib/format.ts';
  import { load, pages } from '#lib/load.svelte.ts';
  import More from '#lib/More.svelte';
  import Problem from '#lib/Problem.svelte';
  import { asked, link } from '#lib/ui.svelte.ts';
  import AccountPanel from './AccountPanel.svelte';
  import MailPanel from './MailPanel.svelte';
  import SignInPanel from './SignInPanel.svelte';

  const q = $derived(asked(page.url));
  const groups = load(() => api.groups());
  const list = $derived(groups.data?.groups ?? []);
  const group = $derived(list.find((g) => g.name === q.get('group')) ?? list.find((g) => !g.admins) ?? list[0]);
  const search = $derived(q.get('search') ?? '');
  const name = $derived(group?.name);
  const accounts = pages<Account>(async (cursor) => {
    if (!name) return { items: [], next: null };
    const r = await api.accounts({ group: name, search, limit: 50, cursor });
    return { items: r.accounts, next: r.nextCursor };
  });
  const id = $derived(q.get('id'));
  const open = $derived(accounts.items.find((a) => a.id === id));
  const go = (more: Record<string, string>) => goto(link('/accounts', { group: group?.name, search, ...more }), { reset: false, replace: !('id' in more) });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const find = (text: string) => { clearTimeout(timer); timer = setTimeout(() => go({ search: text.trim() }), 300); };
  const title = (g: { name: string; admins: boolean }) => (g.admins ? 'Administrators' : g.name);
  const extra = $derived(group?.fields.find((f) => f.name === 'name')?.name);

  function changed(a?: Account) {
    const i = accounts.items.findIndex((x) => x.id === a?.id);
    if (a && i >= 0) accounts.items[i] = a; else { void accounts.reload(); void groups.reload(); }
  }
</script>

<svelte:head><title>Accounts · PBVex</title></svelte:head>

<div class="stack">
  <div class="spread">
    <h1>Accounts</h1>
    {#if group}<div class="row">{#if group.settings}<button onclick={() => go({ id: 'sign-in' })}>Sign-in</button>{/if}{#if group.templates}<button onclick={() => go({ id: 'mail' })}>Emails</button>{/if}<button class="main" onclick={() => go({ id: 'new' })}>New {group.admins ? 'administrator' : 'account'}</button></div>{/if}
  </div>
  <Problem from={groups} what="accounts" />
  {#if group}
    <div class="row tabs" role="group" aria-label="Groups">
      {#each list as g (g.id)}<a href={link('/accounts', { group: g.name })} aria-current={g === group ? 'page' : undefined}>{title(g)} <span class="soft small number">{count(g.accounts)}</span></a>{/each}
    </div>
    <div class="spread">
      <input class="search" type="search" placeholder="Find by email or id" aria-label="Find by email or id" value={search} oninput={(e) => find(e.currentTarget.value)} />
      <span class="soft small">Signs in with {[group.signIn.password && 'a password', group.signIn.otp && 'a mailed code', ...group.signIn.oauth2].filter(Boolean).join(', ') || 'nothing yet'}{group.signIn.mfa ? ', in two steps' : ''}{group.settings && !group.admins ? (group.settings.signUp === 'open' ? '. Anybody can create an account' : '. Only administrators add accounts') : ''}</span>
    </div>
    <Problem from={accounts} what="accounts" />
    {#if accounts.items.length}
      <div class="scroll"><table>
        <thead><tr><th>Email</th>{#if extra}<th>Name</th>{/if}<th>Confirmed</th><th>Id</th><th>Created</th></tr></thead>
        <tbody>
          {#each accounts.items as a (a.id)}
            <tr><td><a data-sveltekit-reset="false" href={link('/accounts', { group: group.name, search, id: a.id })}>{a.email || 'no email'}</a>{#if a.id === session.id}<span class="soft"> (you)</span>{/if}</td>{#if extra}<td>{a[extra]}</td>{/if}<td class="soft">{a.verified ? 'yes' : 'no'}</td><td class="mono soft">{a.id}</td><td class="soft" title={exact(a.created)}>{when(a.created)}</td></tr>
          {/each}
        </tbody>
      </table></div>
    {/if}
    <More list={accounts} none={search ? 'No account matches.' : 'Nobody has an account yet.'} />
  {/if}
</div>

{#if group?.templates && id === 'mail'}<MailPanel {group} templates={group.templates} close={() => go({ id: '' })} changed={() => groups.reload()} />
{:else if group?.settings && id === 'sign-in'}<SignInPanel {group} settings={group.settings} close={() => go({ id: '' })} changed={() => groups.reload()} />
{:else if group && (id === 'new' || open)}{#key id}<AccountPanel {group} account={open} close={() => go({ id: '' })} {changed} />{/key}{/if}

<style>
  .search { width: 18rem; }
  .tabs { gap: 1.2rem; border-bottom: 1px solid var(--line); }
  .tabs a { color: var(--soft); text-decoration: none; padding: 0.35rem 0; margin-bottom: -1px; border-bottom: 2px solid transparent; }
  .tabs a[aria-current] { color: var(--text); font-weight: 570; border-color: var(--accent); }
  td { white-space: nowrap; }
</style>
