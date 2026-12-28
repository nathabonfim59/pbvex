<script lang="ts">
  /** Two people with the same live query. Nothing leaves the page. */
  let messages = $state([{ id: 1, from: 'Ada', body: 'Is the new version up?' }, { id: 2, from: 'Grace', body: 'Since this morning.' }]);
  const people = ['Ada', 'Grace'];
  let drafts = $state(['Good, then I’ll tell them', '']);
  let next = 3;
  function send(e: SubmitEvent, i: number) {
    e.preventDefault();
    const body = drafts[i]!.trim();
    if (!body) return;
    messages = [...messages, { id: next++, from: people[i]!, body }].slice(-4);
    drafts[i] = '';
  }
</script>

<div class="live">
  {#each people as who, i (who)}
    <section aria-label="{who}’s window">
      <h3>{who}</h3>
      <ul aria-live={i ? undefined : 'polite'}>{#each messages as m (m.id)}<li class={{ own: m.from === who }}><span class="soft small">{m.from}</span> {m.body}</li>{/each}</ul>
      <form onsubmit={(e) => send(e, i)}><input aria-label="Message from {who}" maxlength="80" placeholder="Say something" bind:value={drafts[i]} /><button>Send</button></form>
    </section>
  {/each}
</div>
<p class="soft small note">A drawing of the idea that runs only in this page, without a server.</p>

<style>
  .live { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr)); border: 1px solid var(--line); background: var(--page); }
  section { display: grid; grid-template: auto 1fr auto / minmax(0, 1fr); min-width: 0; }
  section + section { border-left: 1px solid var(--line); }
  h3 { padding: 0.6rem 1rem; background: var(--side); border-bottom: 1px solid var(--line); }
  ul { list-style: none; padding: 1rem; display: grid; gap: 0.45rem; align-content: end; min-height: 12.5rem; }
  li { overflow-wrap: anywhere; line-height: 1.4; border-left: 3px solid var(--line); padding-left: 0.6rem; }
  li.own { border-color: var(--accent); }
  li span { display: block; }
  form { display: flex; border-top: 1px solid var(--line); }
  input { flex: 1; min-width: 0; font: inherit; font-size: 1rem; color: inherit; background: none; border: 0; padding: 0.7rem 1rem; }
  button { font: 600 0.95rem system-ui, sans-serif; color: var(--accent); background: none; border: 0; padding: 0 1.1rem; min-height: 2.75rem; cursor: pointer; }
  input:focus-visible, button:focus-visible { outline-offset: -3px; }
  .note { margin-top: 0.6rem; }
  @media (max-width: 38rem) { section + section { border-left: 0; border-top: 1px solid var(--line); } }
  @media (prefers-reduced-motion: no-preference) { li { animation: in 0.25s ease-out; } @keyframes in { from { opacity: 0; translate: 0 0.4rem; } } }
</style>
