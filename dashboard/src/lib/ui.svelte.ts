import { reason } from '#lib/api.svelte.ts';

type Question = { title: string; text: string; go: string; danger?: boolean };
/** The question on the screen, and the last thing that was said. */
export const ui = $state({ question: undefined as Question | undefined, said: '', bad: false });
let answer: ((yes: boolean) => void) | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Asks before something that can't be taken back. */
export function sure(question: Question): Promise<boolean> {
  answer?.(false);
  ui.question = question;
  return new Promise((resolve) => { answer = resolve; });
}
export function reply(yes: boolean) {
  ui.question = undefined;
  answer?.(yes);
  answer = undefined;
}

export function say(text: string, bad = false) {
  clearTimeout(timer);
  Object.assign(ui, { said: text, bad });
  timer = setTimeout(() => { ui.said = ''; }, bad ? 12_000 : 5_000);
}

/** Does something that a button started, and says what came of it. */
export async function act(f: () => Promise<unknown>, done = ''): Promise<boolean> {
  try {
    await f();
    if (done) say(done);
    return true;
  } catch (e) {
    say(reason(e), true);
    return false;
  }
}

export async function copy(text: string, what = 'Copied.') {
  try { await navigator.clipboard.writeText(text); say(what); } catch { say('The browser didn’t allow copying.', true); }
}

/** The part of the address after `?`, which with hash routing belongs to the hash. */
export const asked = (url: { hash: string }) => new URLSearchParams(url.hash.split('?')[1] ?? '');
export function link(path: string, given: Record<string, string | undefined> = {}): string {
  const q = new URLSearchParams(Object.entries(given).filter((x): x is [string, string] => !!x[1])).toString();
  return `#${path}${q ? `?${q}` : ''}`;
}
