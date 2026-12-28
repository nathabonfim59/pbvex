#!/usr/bin/env node
// @ts-check
/**
 * Writes the reference pages of the documentation, site/docs/reference/*.md, from the types and comments in the
 * packages. With --check it only says whether they are current. The packages have to be built before, which
 * `pnpm docs:api` and `pnpm docs:check` do.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = join(root, 'site/docs/reference');

/** Per package: the pages with their entry points, their titles, and the line below the title. */
const packages = {
  pbvex: {
    'pbvex-server': ['server', 'pbvex/server', 'What functions, schemas and schedules are made of.'],
    'pbvex-values': ['values', 'pbvex/values', 'Validators for arguments, results and documents.'],
    'pbvex-component': ['component', 'pbvex/component', 'Types and builders of components, for tools that need nothing else.'],
    pbvex: ['index', 'pbvex', 'What the package exports without a path: the same as its parts.'],
  },
  client: { client: ['index', '@pbvex/client', 'The client that the other packages are built on.'] },
  react: { react: ['index', '@pbvex/react', 'The provider and the hooks for React.'] },
  svelte: { svelte: ['index', '@pbvex/svelte', 'Queries as state, for Svelte 5.'] },
  protocol: { protocol: ['index', '@pbvex/protocol', 'What the packages and the server say to each other. Apps rarely need it.'] },
};

const work = mkdtempSync(join(tmpdir(), 'pbvex-reference-'));
/** @type {Record<string, string>} */
const pages = {};

/** @param {string} name @param {Record<string, string[]>} wanted */
async function generate(name, wanted) {
  const dir = join(root, 'packages', name);
  const src = join(dir, name === 'pbvex' ? 'src/runtime' : 'src');
  const options = join(work, `${name}.json`);
  writeFileSync(options, JSON.stringify({
    plugin: ['typedoc-plugin-markdown'],
    router: 'module',
    entryPoints: Object.values(wanted).map(([entry]) => join(src, `${entry}.ts`)),
    tsconfig: join(dir, 'tsconfig.json'),
    out: join(work, name),
    logLevel: 'Error',
    disableSources: true,
    excludeExternals: true,
    excludePrivate: true,
    excludeProtected: true,
    excludeInternal: true,
    sort: ['kind', 'alphabetical'],
    readme: 'none',
    hidePageHeader: true,
    hideBreadcrumbs: true,
    useCodeBlocks: true,
    parametersFormat: 'table',
    interfacePropertiesFormat: 'table',
    classPropertiesFormat: 'table',
    typeAliasPropertiesFormat: 'table',
    propertyMembersFormat: 'table',
    enumMembersFormat: 'table',
  }));
  // The plugin is found from the root of the repository.
  await promisify(execFile)('pnpm', ['exec', 'typedoc', '--options', options], { cwd: root });
  for (const [page, [entry, title, about]] of Object.entries(wanted)) {
    const file = [entry, 'README'].map((f) => join(work, name, `${f}.md`)).find((f) => existsSync(f));
    let text = readFileSync(/** @type {string} */ (file), 'utf8').replace(/^# .*\n+/, '');
    for (const [other, [from]] of Object.entries(wanted)) text = text.replaceAll(`](${from}.md`, `](${other}.md`);
    pages[`${page}.md`] = `# ${title}\n\n${about}\n\n<!-- Made by \`pnpm docs:api\`. Change the comments in the package instead. -->\n\n${text.trim()}\n`;
  }
}

try {
  await Promise.all(Object.entries(packages).map(([name, wanted]) => generate(name, wanted)));
} finally { rmSync(work, { recursive: true, force: true }); }

const there = existsSync(out) ? readdirSync(out) : [];
if (process.argv.includes('--check')) {
  const old = [...new Set([...there, ...Object.keys(pages)])].filter((f) => !pages[f] || !there.includes(f) || readFileSync(join(out, f), 'utf8') !== pages[f]);
  if (old.length) { console.error(`Not current in site/docs/reference: ${old.join(', ')}. Run pnpm docs:api.`); process.exitCode = 1; } else console.log('The reference pages are current.');
} else {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [f, text] of Object.entries(pages)) writeFileSync(join(out, f), text);
  console.log(`Wrote ${Object.keys(pages).length} pages to site/docs/reference`);
}
