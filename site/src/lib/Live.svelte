<script lang="ts">
  /** The same live query in three pages, and what happens in between when a task is ticked. Nothing leaves the page. */
  let tasks = $state([
    { id: 1, title: 'Write the schema', done: true },
    { id: 2, title: 'Book the room', done: false },
    { id: 3, title: 'Send the invites', done: false },
  ]);
  const pages = ['React', 'Svelte', 'Plain HTML'];
  const steps: [name: string, text: string][] = [
    ['tasks.set', 'runs as one transaction'],
    ['tasks.list', 'read this row, so it runs again'],
    ['Every page', 'gets the new result'],
  ];
  /** The step that is happening, or none. */
  let at = $state(-1);
  let changed = $state(0);
  let from = $state(-1);
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  async function tick(id: number, page: number) {
    if (at >= 0) return;
    [changed, from] = [id, page];
    at = 0;
    await wait(420);
    at = 1;
    await wait(420);
    at = 2;
    const t = tasks.find((t) => t.id === id)!;
    t.done = !t.done;
    await wait(900);
    [at, changed, from] = [-1, 0, -1];
  }
</script>

<div class="live">
  <div class="wrap pages">
    {#each pages as name, i (name)}
      <section aria-label="Page in {name}">
        <h2>{name}</h2>
        {#each tasks as t (t.id)}
          <button type="button" aria-pressed={t.done} class={{ now: changed === t.id && (at === 2 || from === i) }} onclick={() => tick(t.id, i)}><svg viewBox="0 0 16 16" aria-hidden="true"><path class="box" d="M1.5 1.5h13v13h-13Z" />{#if t.done}<path d="m4.4 8.2 2.5 2.5 4.8-5.3" />{/if}</svg><span>{t.title}</span></button>
        {/each}
      </section>
    {/each}
  </div>
  <!-- The server: one bar over the whole width, whose cells are what it does. -->
  <ol class="server">
    <li class="end" aria-hidden="true"></li>
    {#each steps as [name, text], i (name)}<li class={{ on: at === i }}><b class={{ code: name.includes('.') }}>{name}</b><span>{text}</span></li>{/each}
    <li class="end" aria-hidden="true"></li>
  </ol>
  <p class="wrap">Tick a task on any page. This drawing runs only here, without a server.</p>
</div>

<style>
  .live { --gap: 4px; margin-top: clamp(2.6rem, 5vw, 4.4rem); }
  .pages { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--gap); }
  section { display: grid; gap: var(--gap); align-content: start; padding: 0.9rem 1.2rem 1.5rem; background: var(--field-deep); }
  h2 { line-height: 1.6; letter-spacing: 0; font-weight: 630; padding: 0 0 0.45rem; font-size: 0.92rem; color: var(--field-soft); }
  button { display: flex; align-items: center; gap: 0.75rem; min-width: 0; min-height: 2.9rem; padding: 0.4rem 0.9rem; background: #1b3a74; color: #fff; font-size: 0.98rem; font-weight: 500; text-align: left; }
  button:hover { background: #24498e; }
  button.now { background: var(--bright); color: #0b1730; }
  button:focus-visible { outline-color: #fff; outline-offset: -4px; }
  button svg { width: 1.05rem; flex: none; fill: none; stroke: currentColor; stroke-width: 2; }
  button[aria-pressed='true']:not(.now) .box { fill: #fff; stroke: #fff; }
  button[aria-pressed='true']:not(.now) path:not(.box) { stroke: var(--field); }
  button[aria-pressed='true'] span { text-decoration: line-through; text-decoration-thickness: 1px; }
  .server { --edge: max(var(--side), calc((100vw - 75rem) / 2)); --side: clamp(1.1rem, 4vw, 3.5rem); list-style: none; padding: 0; display: grid; grid-template-columns: calc(var(--edge) - var(--gap)) repeat(3, minmax(0, 1fr)) calc(var(--edge) - var(--gap)); gap: var(--gap); }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.8rem; min-height: 4.1rem; padding: 0.6rem 1.2rem; background: var(--field-bar); color: #fff; line-height: 1.4; }
  li b { font-weight: 640; }
  li .code { font: 650 1rem var(--mono); }
  li span { font-size: 0.93rem; }
  li.end { padding: 0; }
  li.on { background: var(--bright); color: #0b1730; }
  p { margin-top: 1rem; font-size: 0.94rem; color: var(--field-soft); }
  @media (max-width: 52rem) {
    .pages { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    section:last-child { display: none; }
    section { padding-inline: 0.7rem; }
    button { gap: 0.5rem; padding-inline: 0.6rem; font-size: 0.9rem; line-height: 1.25; }
    .server { grid-template-columns: minmax(0, 1fr); }
    .end { display: none; }
    li { min-height: 3.2rem; padding-inline: var(--side); }
  }
  @media (prefers-reduced-motion: no-preference) { li, button { transition: background-color 0.18s; } }
</style>
