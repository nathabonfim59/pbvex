import { Marked, type Token, type Tokens } from 'marked';
import { languageName, mark } from '#lib/code.ts';

/** The pages in the order in which one would read them. Those under `reference` are made by `pnpm docs:api`. */
const ORDER: [group: string, slugs: string[]][] = [
  ['Start', ['getting-started']],
  ['Write the app', ['functions', 'schema', 'queries', 'scheduling', 'files', 'images', 'sign-in', 'permissions', 'emails', 'components', 'webhooks']],
  ['Use it', ['client', 'react', 'svelte', 'testing']],
  ['Run it', ['command-line', 'self-hosting', 'configuration', 'databases', 'dashboard', 'backups', 'upgrading', 'limits']],
  ['Reference', ['reference/pbvex-server', 'reference/pbvex-values', 'reference/pbvex-component', 'reference/pbvex', 'reference/client', 'reference/react', 'reference/svelte', 'reference/protocol']],
];
const texts = import.meta.glob<string>('/docs/**/*.md', { query: '?raw', import: 'default', eager: true });

export interface Page { slug: string; title: string; about: string; text: string }
function read(slug: string): Page {
  const text = texts[`/docs/${slug}.md`];
  const [, title, about] = /^# (.+)\n\n(.+)\n/.exec(text ?? '') ?? [];
  if (!text || !title || !about) throw new Error(`docs/${slug}.md must start with a title and one line about it`);
  return { slug, title, about, text: text.slice(text.indexOf(about) + about.length) };
}
export const groups = ORDER.map(([name, slugs]) => ({ name, pages: slugs.map(read) }));
export const pages = groups.flatMap((g) => g.pages);
if (Object.keys(texts).length !== pages.length) throw new Error('a page in docs/ is missing in ORDER');

const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const anchor = (s: string) => s.toLowerCase().replace(/<[^>]*>|&#39;|'/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');

/** `linkTo` gives the address of another page. */
export async function render(page: Page, linkTo: (slug: string) => string): Promise<{ html: string; parts: { id: string; name: string }[] }> {
  const parts: { id: string; name: string }[] = [];
  // Generated pages have links to headings as GitHub names them, where a second one of a name gets a number.
  const generated = page.slug.startsWith('reference/');
  const seen = new Map<string, number>();
  const numbered = (s: string) => {
    const id = s.toLowerCase().replace(/<[^>]*>|&\w+;/g, '').replace(/[^\w\s-]/g, '').trim().replace(/^_+/, '').replace(/\s/g, '-');
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    return n ? `${id}-${n}` : id;
  };
  const marks = new Map<Token, string>();
  const marked = new Marked({
    async: true,
    walkTokens: async (t) => {
      if (t.type === 'code') marks.set(t, await mark(t.text, (t as Tokens.Code).lang?.split(' ')[0] ?? 'text'));
    },
    renderer: {
      heading({ tokens, depth }) {
        const name = this.parser.parseInline(tokens);
        const id = generated ? numbered(name) : anchor(name);
        if (depth === (generated ? 3 : 2)) parts.push({ id, name });
        return `<h${depth} id="${id}">${name}</h${depth}>\n`;
      },
      code(token) {
        // What follows the language is for test/docs.mjs, unless it is the path of a file.
        const [, lang = '', what = ''] = /^(\S*) ?(.*)$/.exec(token.lang ?? '') ?? [];
        const file = /[./]/.test(what) ? what.replace(/#.*/, '').replace('*', '…') : '';
        const title = file || ({ output: 'Output', dev: 'Output of pbvex dev' }[what] ?? languageName(lang));
        const pre = `<pre class="code" tabindex="0" role="group" aria-label="${safe(title)}"><code>${marks.get(token)}</code></pre>`;
        // The reference has hundreds of signatures, which nobody copies.
        if (generated) return `<figure>${pre}</figure>\n`;
        const copy = title.startsWith('Output') ? '' : '<button type="button" data-copy hidden><span aria-live="polite">Copy</span></button>';
        return `<figure><figcaption>${file ? `<code>${safe(title)}</code>` : safe(title)}${copy}</figcaption>${pre}</figure>\n`;
      },
      link({ href, tokens }) {
        const [, name, rest = ''] = /^([\w-]+)\.md(#.*)?$/.exec(href) ?? [];
        const slug = name && (generated ? `reference/${name}` : name);
        if (slug && !pages.some((p) => p.slug === slug)) throw new Error(`${page.slug}: there is no page ${slug}`);
        return `<a href="${safe(slug ? linkTo(slug) + rest : href)}">${this.parser.parseInline(tokens)}</a>`;
      },
      table(token) {
        // On a phone the cells stand below each other. With many columns, each then needs the name of its own.
        const named = (i: number, tag: string) => (tag === 'td' && i > 0 && token.header.length > 3 ? ` data-column="${safe(token.header[i].text)}"` : '');
        const row = (cells: typeof token.header, tag: string) => `<tr role="row">${cells.map((c, i) => `<${tag} role="${tag === 'th' ? 'columnheader' : 'cell'}"${named(i, tag)}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
        return `<div class="table"><table role="table"><thead role="rowgroup">${row(token.header, 'th')}</thead><tbody role="rowgroup">${token.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>\n`;
      },
    },
  });
  return { html: await marked.parse(page.text), parts };
}

/** The parts of all pages for the search: guides with their text, and the reference with its names. */
export async function searchIndex(): Promise<{ page: string; at: string; title: string; text: string }[]> {
  const code = /^```.*\n([^]*?)^```$/gm;
  /** The code comes last, so that what is shown of a part is its text. */
  const plain = (s: string) => [s.replace(code, ' '), ...[...s.matchAll(code)].map((m) => m[1]!)].join(' ').replace(/<[^>]*>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*|]|-{3,}/gm, ' ').replace(/\s+/g, ' ').trim();
  const decoded = (s: string) => s.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return (await Promise.all(pages.map(async (p) => {
    const { parts } = await render(p, (slug) => slug);
    const texts = p.slug.startsWith('reference/') ? [''] : p.text.split(/^## /m);
    return [
      { page: p.title, at: `${p.slug}/`, title: p.title, text: `${p.about} ${plain(texts[0]!)}`.trim() },
      ...parts.map(({ id, name }, i) => ({ page: p.title, at: `${p.slug}/#${id}`, title: decoded(name), text: plain((texts[i + 1] ?? '').replace(/^.*\n/, '')) })),
    ];
  }))).flat();
}
