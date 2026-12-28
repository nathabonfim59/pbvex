<script lang="ts">
  import { api, type Fn } from '#lib/api.svelte.ts';
  import { load } from '#lib/load.svelte.ts';
  import Problem from '#lib/Problem.svelte';
  import { typeText } from '#lib/values.ts';
  import { kinds } from './kinds.ts';

  const functions = load(() => api.functions());
  let search = $state('');
  let kind = $state('');
  const found = $derived((functions.data?.functions ?? []).filter((f) => (!kind || f.type === kind) && `${f.module} ${f.export} ${f.name}`.toLowerCase().includes(search.trim().toLowerCase())));
  const modules = $derived(Object.entries(Object.groupBy(found, (f) => f.module)) as [string, Fn[]][]);
</script>

<svelte:head><title>Functions · PBVex</title></svelte:head>

<div class="stack">
  <h1>Functions</h1>
  <Problem from={functions} what="functions" />
  {#if functions.data?.functions.length}
    <div class="row">
      <input class="search" type="search" placeholder="Find a function" aria-label="Find a function" bind:value={search} />
      <select class="fit" aria-label="Kind" bind:value={kind}><option value="">All kinds</option>{#each Object.entries(kinds) as [k, name] (k)}<option value={k}>{name}</option>{/each}</select>
    </div>
    {#each modules as [module, list] (module)}
      <section class="stack tight">
        <h2 class="mono">{module}{#if list[0]?.component}<span class="soft">{` in ${list[0].component}`}</span>{/if}</h2>
        <div class="scroll">
          <table>
            <tbody>
              {#each list as f (f.name)}
                <tr>
                  <td class="name"><a href="#/functions/{encodeURIComponent(f.name)}">{f.export}</a></td>
                  <td class="kind soft">{kinds[f.type]}{f.visibility === 'internal' ? ', internal' : ''}</td>
                  <td class="mono soft args">{f.route ? `${f.route.method} ${f.route.path || `${f.route.prefix}*`}` : f.args ? typeText(f.args) : 'any arguments'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    {:else}<p class="soft">No function matches.</p>{/each}
  {:else if functions.data}<p class="soft">There are no functions yet. They come with your first deployment: <code>npx pbvex deploy</code></p>
  {:else if functions.loading}<p class="soft">Loading…</p>{/if}
</div>

<style>
  .search { width: 18rem; }
  h2 { font-size: 0.92rem; }
  .name { width: 14rem; font-weight: 570; }
  .kind { width: 11rem; white-space: nowrap; }
  .args { overflow-wrap: anywhere; }
  @media (max-width: 40rem) { .args { display: none; } .name, .kind { width: auto; } }
</style>
