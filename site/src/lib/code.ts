import { bundledLanguages, codeToHtml, createCssVariablesTheme } from 'shiki';

const theme = createCssVariablesTheme({ name: 'pbvex', variablePrefix: '--', fontStyle: false });
/** The kinds of words that have a color, and the class of each in app.css. */
const KINDS: Record<string, string> = { comment: 'c', string: 's', 'string-expression': 's', keyword: 'k', function: 'f' };

/** The lines of `code` with their words marked, for a `pre` with the class `code`. Only while the site is built. */
export async function mark(code: string, lang: string): Promise<string> {
  const html = await codeToHtml(code, { lang: lang in bundledLanguages ? lang : 'text', theme });
  // In a shell every argument counts as a string, and a color for all is one for none: only quoted ones get it.
  // A class is shorter than a style, and the reference has thousands of them.
  return html
    .replace(/^<pre[^>]*><code>|<\/code><\/pre>$/g, '')
    .replace(/<span class="line">(.*)<\/span>$/gm, '$1')
    .replace(/<span style="color:var\(--(?:token-)?([\w-]+)\)">([^<]*)<\/span>/g, (_, kind: string, text: string) => (KINDS[kind] && text.trim() && !(lang === 'sh' && kind.startsWith('string') && !/^\s*(['"]|&#x2[27];|&quot;)/.test(text)) ? `<span class="${KINDS[kind]}">${text}</span>` : text));
}

const NAMES: Record<string, string> = { sh: 'Shell', ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', json: 'JSON', html: 'HTML', svelte: 'Svelte', sql: 'SQL' };
export const languageName = (lang: string) => NAMES[lang] ?? 'Text';
