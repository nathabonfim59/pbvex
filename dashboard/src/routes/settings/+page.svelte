<script lang="ts">
  import { api } from '#lib/api.svelte.ts';
  import { bytes, count, duration } from '#lib/format.ts';
  import { load } from '#lib/load.svelte.ts';
  import Problem from '#lib/Problem.svelte';

  const settings = load(() => api.settings());
  const s = $derived(settings.data);
  const yes = (x: unknown) => (x ? 'yes' : 'no');
  const size = (n: number) => (n ? bytes(n) : 'no limit');
  type Row = [name: string, value: string, note?: string];
  const parts = $derived.by((): [string, Row[]][] => {
    if (!s) return [];
    const { storage: f, mail: m, pages: p, limits: l } = s;
    return [
      ['Server', [
        ['Address of the app', s.appUrl || 'not set', s.appUrl ? undefined : 'Links in emails need it.'],
        ['Listens on', s.listen],
        ['Development mode', yes(s.dev)],
        ['Deploys without an administrator', yes(s.devDeployToken), s.devDeployToken ? 'Whoever has the development token can deploy.' : undefined],
        ['Pages of the app', p?.publicDir || 'none', p?.publicDir && p.indexFallback ? 'Unknown addresses show index.html.' : undefined],
      ]],
      ['Functions', [
        ['Longest run', duration(s.functions?.timeoutMs ?? 0)],
        ...(l ? ([['Largest arguments', bytes(l.argsBytes)], ['Largest result', bytes(l.returnBytes)], ['Largest deployment', bytes(l.uploadBytes)]] as Row[]) : []),
      ]],
      ['Files', [
        ['Kept', f.backend === 's3' ? `in the bucket ${f.bucket}` : 'on the disk of the server', f.endpoint ?? undefined],
        ['Served at', f.baseUrl || f.basePath],
        ['Largest file', size(f.maxFileBytes)],
        ['Most files', f.maxFiles ? count(f.maxFiles) : 'no limit'],
        ['Most for one upload link', size(f.tokenMaxBytes)],
        ['Allowed types', f.allowedTypes?.length ? f.allowedTypes.join(', ') : 'all'],
        ['Upload links last', duration(f.uploadTtlMs)],
        ['Download links last', duration(f.urlTtlMs)],
      ]],
      ['Email', m.configured ? [
        ['Sent through', `${m.host}:${m.port}`, m.tls ? 'With TLS from the start.' : undefined],
        ['Signs in there', m.username ? (m.password ? 'with a name and password' : 'with a name, but no password') : 'no'],
        ['From', m.senderName ? `${m.senderName} <${m.senderAddress}>` : m.senderAddress],
        ['Name of the app in emails', m.appName || 'not set'],
      ] : [['Set up', 'no', 'Confirmations, password resets and mail from functions aren’t sent.']]],
    ];
  });
</script>

<svelte:head><title>Settings · PBVex</title></svelte:head>

<div class="stack page">
  <div class="stack tight"><h1>Settings</h1><p class="soft">What this server runs with. It comes from its options and environment, so it is changed there, and <code>pbvex --help</code> lists all of it.</p></div>
  <Problem from={settings} what="its settings" />
  {#each parts as [name, rows] (name)}
    <section class="stack tight"><h2>{name}</h2>
      <dl class="facts">{#each rows as [k, v, note] (k)}<dt>{k}</dt><dd>{v}{#if note}<div class="soft small">{note}</div>{/if}</dd>{/each}</dl>
    </section>
  {/each}
  {#if s?.variables?.length}
    <section class="stack tight"><h2>Environment variables of components</h2>
      <dl class="facts">{#each s.variables as v (`${v.component}/${v.name}`)}<dt class="mono">{v.name}</dt><dd class={v.set ? '' : 'error'}>{v.set ? 'set' : 'missing'}{#if v.component}<span class="soft">, used by {v.component}</span>{/if}</dd>{/each}</dl>
    </section>
  {/if}
</div>

<style>
  .page { gap: 1.8rem; max-width: 52rem; }
</style>
