import { reason, Failure } from '#lib/api.svelte.ts';

/**
 * Loads something, and again whenever a state that `get` reads before its first `await` changes. The old data stays
 * until the new data is there, and an answer that was overtaken by a newer request is dropped.
 */
export function load<T>(get: () => Promise<T>) {
  const out = $state({ data: undefined as T | undefined, error: '', missing: false, loading: true });
  let turn = 0;
  async function start(asked: Promise<T>) {
    const mine = ++turn;
    out.loading = true;
    try {
      const data = await asked;
      if (mine === turn) Object.assign(out, { data, error: '', missing: false });
    } catch (e) {
      if (mine === turn) Object.assign(out, { data: undefined, error: reason(e), missing: e instanceof Failure && e.missing });
    }
    if (mine === turn) out.loading = false;
  }
  $effect(() => { void start(get()); return () => { turn++; }; });
  return {
    get data() { return out.data; },
    get error() { return out.error; },
    get missing() { return out.missing; },
    get loading() { return out.loading; },
    reload: () => start(get()),
    set(data: T) { out.data = data; },
  };
}
export type Loaded<T> = ReturnType<typeof load<T>>;

/** Runs `f` every `ms` while the page is visible. For use while a component starts. */
export function every(ms: number, f: () => unknown) {
  $effect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible') f(); }, ms);
    return () => clearInterval(timer);
  });
}

/** A list that comes in pages. It starts again whenever a state that `get` reads before its first `await` changes. */
export function pages<T, R = unknown>(get: (cursor: string | null) => Promise<{ items: T[]; next: string | null; rest?: R }>) {
  const out = $state({ items: [] as T[], next: null as string | null, rest: undefined as R | undefined, error: '', missing: false, loading: true });
  let turn = 0;
  async function start(asked: Promise<{ items: T[]; next: string | null; rest?: R }>, add: boolean) {
    const mine = ++turn;
    out.loading = true;
    try {
      const { items, next, rest } = await asked;
      if (mine !== turn) return;
      if (add) out.items.push(...items); else out.items = items;
      Object.assign(out, { next, rest, error: '', missing: false });
    } catch (e) {
      if (mine !== turn) return;
      if (!add) out.items = [];
      Object.assign(out, { next: add ? out.next : null, error: reason(e), missing: e instanceof Failure && e.missing });
    }
    out.loading = false;
  }
  $effect(() => { void start(get(null), false); return () => { turn++; }; });
  return {
    get items() { return out.items; },
    set items(x: T[]) { out.items = x; },
    get rest() { return out.rest; },
    get error() { return out.error; },
    get missing() { return out.missing; },
    get loading() { return out.loading; },
    get hasMore() { return out.next !== null; },
    more: () => start(get(out.next), true),
    reload: () => start(get(null), false),
  };
}

type Page<T> = { stream: string; items: T[] };
/** The newest entries of something that goes on, with the new ones added as they come. For use while a component starts. */
export function follow<T extends { seq: number }>(get: (q: { after?: number; before?: number; limit: number }) => Promise<Page<T>>, ms = 2000) {
  const limit = 100;
  const out = $state({ items: [] as T[], older: false, error: '', missing: false, loading: true, paused: false, restarted: false });
  let stream = '';
  let turn = 0;
  let busy = false;
  async function step(asked: Promise<Page<T>>, how: 'first' | 'new' | 'old') {
    const mine = how === 'first' ? ++turn : turn;
    busy = true;
    if (how !== 'new') out.loading = true;
    try {
      const { stream: from, items } = await asked;
      if (mine !== turn) return;
      out.error = '';
      out.missing = false;
      if (how !== 'first' && from !== stream) { out.restarted = true; void step(get({ limit }), 'first'); return; }
      stream = from;
      if (how === 'first') { out.items = items; out.older = items.length === limit; }
      else if (how === 'old') { out.items.push(...items); out.older = items.length === limit; }
      // With a full page there may be more between it and what is shown, so it starts over from there.
      else if (items.length === limit) { out.items = items; out.older = true; }
      else if (items.length) out.items.unshift(...items);
    } catch (e) {
      if (mine === turn) Object.assign(out, { error: reason(e), missing: e instanceof Failure && e.missing });
    } finally {
      if (mine === turn) { busy = false; out.loading = false; }
    }
  }
  $effect(() => { void step(get({ limit }), 'first'); return () => { turn++; busy = false; }; });
  every(ms, () => { if (!out.paused && !busy && !out.missing) void step(get({ limit, after: out.items[0]?.seq ?? 0 }), 'new'); });
  return {
    get items() { return out.items; },
    get hasMore() { return out.older; },
    get error() { return out.error; },
    get missing() { return out.missing; },
    get loading() { return out.loading; },
    get restarted() { return out.restarted; },
    get paused() { return out.paused; },
    set paused(x: boolean) { out.paused = x; },
    more: () => step(get({ limit, before: out.items.at(-1)?.seq }), 'old'),
    reload: () => step(get({ limit }), 'first'),
  };
}
