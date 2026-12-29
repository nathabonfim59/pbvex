// Checks the built pages. `pnpm test` builds them first. It needs `agent-browser` on the path.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const BUILD = fileURLToPath(new URL('../build/', import.meta.url));
const files = readdirSync(BUILD, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => posix.join(f.parentPath.slice(BUILD.length - 1), f.name).replace(/^\//, ''));
const read = (f) => readFileSync(join(BUILD, f), 'utf8');
const html = files.filter((f) => f.endsWith('.html')).sort();
const addressOf = (f) => `/${f.replace(/index\.html$/, '')}`;
const failures = [];
/** The directory of the site at its address, such as /pbvex/. Only 404.html names it. */
const directory = new URL(/<loc>([^<]+)<\/loc>/.exec(read('sitemap.xml'))[1]).pathname;
const check = (what, f) => { try { f(); } catch (e) { failures.push(`${what}: ${e.message}`); } };
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// --- what stands in the files ---
const ids = new Map(html.map((f) => [f, new Set([...read(f).matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])))]));
const [titles, abouts, outside] = [new Map(), new Map(), new Set()];
let links = 0;
for (const f of html) {
  const text = read(f);
  const one = (re, what) => { const all = [...text.matchAll(re)]; assert.equal(all.length, 1, `${all.length} times ${what}`); return decode(all[0][1]); };
  check(f, () => {
    assert.match(text, /<html lang="en">/);
    one(/<h1[ >]([^]*?)<\/h1>/g, 'h1');
    const title = one(/<title>([^<]+)<\/title>/g, 'title');
    const about = one(/<meta name="description" content="([^"]+)"/g, 'description');
    assert.ok(title.includes('PBVex') && title.length <= 65, `title: ${title}`);
    assert.ok(about.length >= 45 && about.length <= 160, `description of ${about.length}: ${about}`);
    for (const [kept, x] of [[titles, title], [abouts, about]]) { assert.ok(!kept.has(x), `as in ${kept.get(x)}: ${x}`); kept.set(x, f); }
  });
  const twice = [...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((x, i, all) => all.indexOf(x) !== i);
  check(f, () => assert.deepEqual(twice, [], 'an id is there twice'));
  // Not in samples of code.
  for (const [, , raw] of text.replace(/<pre[ >][^]*?<\/pre>/g, '').matchAll(/\s(href|src)="([^"]*)"/g)) {
    const to = decode(raw);
    if (/^[a-z]+:/.test(to)) { outside.add(to); check(f, () => assert.match(to, /^https:/)); continue; }
    links++;
    const url = new URL(to, `http://x${addressOf(f)}`);
    const whole = f === '404.html' && !to.startsWith('#');
    if (whole) check(f, () => assert.ok(url.pathname.startsWith(directory), `outside of the site: ${to}`));
    const path = decodeURIComponent(url.pathname).slice(whole ? directory.length : 1);
    const target = path === '' || path.endsWith('/') ? `${path}index.html` : path;
    check(f, () => {
      assert.ok(files.includes(target), `no page for ${to}`);
      if (url.hash) assert.ok(ids.get(target)?.has(decodeURIComponent(url.hash.slice(1))), `no such place: ${to}`);
    });
  }
}
const found = JSON.parse(read('search.json'));
check('search.json', () => {
  for (const { at, title, text } of found) {
    const [path, id] = at.split('#');
    assert.ok(title && ids.get(`docs/${path}index.html`), `no page for ${at}`);
    if (id) assert.ok(ids.get(`docs/${path}index.html`).has(id), `no such place: ${at}`);
    assert.ok(!/<|```/.test(title) && !text.includes('```'), `not plain: ${title}`);
  }
});
check('404.html', () => assert.ok(!/(href|src)="\./.test(read('404.html')), 'it has relative addresses, which break in a directory'));
const map = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const root = map[0];
check('sitemap.xml', () => assert.deepEqual(map.map((u) => `/${u.slice(root.length)}`).sort(), html.filter((f) => f !== '404.html').map(addressOf).sort()));
check('robots.txt', () => assert.ok(read('robots.txt').includes(`\nSitemap: ${root}sitemap.xml\n`)));
const sources = readdirSync(new URL('../src/', import.meta.url), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && readFileSync(join(f.parentPath, f.name), 'utf8').includes(new URL(root).host)).map((f) => f.name);
check('the address of the site', () => assert.deepEqual(sources, new URL(root).host.endsWith('.example') ? ['address.ts'] : []));
if (new URL(root).host.endsWith('.example')) console.log(`note the address of the site is still a placeholder: ${root}`);
console.log(`     ${html.length} pages, ${links} links inside, ${outside.size} to other sites: ${[...outside].join(' ')}`);

// --- how they are in a browser ---
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml', '.json': 'application/json' };
const web = createServer((q, r) => {
  if (q.url === '/axe.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(axe);
  const asked = decodeURIComponent(q.url.split('?')[0]);
  const path = asked.slice(asked.startsWith(directory) ? directory.length : 1);
  const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
  const there = files.includes(file);
  r.writeHead(there ? 200 : 404, { 'content-type': there ? TYPES[extname(file)] ?? 'application/octet-stream' : 'text/html' }).end(readFileSync(join(BUILD, there ? file : '404.html')));
});
await new Promise((done) => web.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${web.address().port}`;
const axe = readFileSync(join(dirname(fileURLToPath(import.meta.resolve('axe-core'))), 'axe.min.js'), 'utf8');
const exec = promisify(execFile);

/** A browser of its own for `f`. */
async function browser(name, f) {
  const cli = async (...args) => {
    const out = JSON.parse((await exec('agent-browser', ['--session', `pbvex-site-${process.pid}-${name.replaceAll(' ', '-')}`, '--json', ...args], { timeout: 60_000, maxBuffer: 1 << 25 }).catch((e) => { if (!e.stdout) throw e; return e; })).stdout);
    if (!out.success) throw new Error(`${args[0]}: ${out.error}`);
    return out.data;
  };
  const run = async (code) => (await cli('eval', `(async () => { ${code} })()`)).result;
  const own = [];
  const check = (what, g) => { try { g(); } catch (e) { own.push(`${what}: ${e.message}`); } };
  try { await f({ cli, run, check }); } catch (e) { own.push(`${name}: ${e.stack}`); } finally { await cli('close').catch(() => {}); }
  console.log(`${own.length ? 'FAIL' : 'ok  '} ${name}`);
  failures.push(...own);
}

const looks = [['light', 1280], ['light', 360], ['dark', 1280], ['dark', 360]].map(([scheme, width]) => () => browser(`${scheme} at ${width}`, async ({ cli, run, check }) => {
  await cli('set', 'viewport', String(width), '780');
  await cli('set', 'media', scheme);
  // The last one is served for an address that doesn't exist, some directories down.
  for (const path of [...html.filter((f) => f !== '404.html').map(addressOf), '/no/such/page']) {
    await cli('open', base + path);
    await run(`const s = document.createElement('script'); s.src = '/axe.js'; const there = new Promise((done, no) => { s.onload = done; s.onerror = no; }); document.head.append(s); await there;`);
    const { wide, dark, faults } = await run(`
      await Promise.all(document.getAnimations().map((a) => a.finished));
      const { violations } = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
      return { wide: document.documentElement.scrollWidth, dark: getComputedStyle(document.documentElement).backgroundColor, faults: violations.map((v) => v.id + ': ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + n.failureSummary.split('\\n').slice(1, 2).join('').trim()).join(' | ')) };`);
    check(`${path} ${scheme} ${width}`, () => {
      assert.ok(wide <= width, `it is ${wide} wide`);
      assert.equal(dark, scheme === 'dark' ? 'rgb(8, 11, 17)' : 'rgb(250, 251, 253)');
      assert.deepEqual(faults, []);
    });
  }
  const errors = await cli('errors');
  check(`${scheme} ${width}`, () => assert.deepEqual(errors.errors ?? errors, []));
}));

const keyboard = () => browser('keyboard', async ({ cli, run, check }) => {
  const now = () => run(`const e = document.activeElement; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { name: (e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\\s+/g, ' ').slice(0, 40), body: e === document.body, ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, seen: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };`);
  for (const width of ['1280', '360']) for (const path of ['/', '/docs/', '/docs/configuration/', '/no/such/page']) {
    await cli('set', 'viewport', width, '780');
    await cli('open', base + path);
    // Everything that can have the focus gets it, in the order of the page, and shows it.
    const expected = await run(`document.documentElement.style.scrollBehavior = 'auto'; return [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"]')].filter((e) => e.tabIndex >= 0 && e.checkVisibility({ visibilityProperty: true })).map((e) => (e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\\s+/g, ' ').slice(0, 40));`);
    const got = [];
    for (let i = 0; i < expected.length; i++) {
      await cli('press', 'Tab');
      const at = await now();
      got.push(at.name);
      check(`keyboard, ${path} ${width}`, () => assert.ok(at.ring && at.seen, `the focus can't be seen on "${at.name}": ${JSON.stringify(at)}`));
    }
    check(`keyboard, ${path} ${width}`, () => assert.deepEqual(got, expected));
    // The first of them leads past the navigation.
    await cli('open', base + path);
    await cli('press', 'Tab');
    await cli('press', 'Enter');
    check(`keyboard, ${path}`, () => assert.equal(got[0], 'Skip to the content'));
    const id = await run(`return document.activeElement.id`);
    check(`keyboard, ${path} ${width}`, () => assert.equal(id, 'content', 'the link to the content does not lead there'));
  }
  // The files of the example are tabs: arrows change between them.
  await cli('open', `${base}/`);
  await run(`document.querySelector('[role=tab][aria-selected=true]').focus();`);
  const shown = () => run(`return [document.activeElement.querySelector('code')?.textContent, document.querySelector('[role=tab][aria-selected=true] code').textContent, [...document.querySelectorAll('.sheet > div')].filter((e) => e.checkVisibility({ visibilityProperty: true })).length];`);
  for (const [key, name] of [['ArrowRight', 'tasks.ts'], ['End', 'Tasks.tsx'], ['ArrowRight', 'schema.ts'], ['ArrowLeft', 'Tasks.tsx'], ['Home', 'schema.ts']]) {
    await cli('press', key);
    const is = await shown();
    check(`tabs, ${key}`, () => assert.deepEqual(is, [name, name, 1]));
  }
});

const tools = () => browser('search, copy, look and menu', async ({ cli, run, check }) => {
  const settled = async (code) => { for (let i = 0; i < 50; i++) { const got = await run(code); if (got) return got; await new Promise((r) => setTimeout(r, 100)); } return null; };
  await cli('set', 'viewport', '1280', '780');
  await cli('set', 'media', 'light');
  // From a page some directories down, and from the one for addresses that don't exist.
  for (const path of ['/docs/reference/client/', '/no/such/page']) {
    await cli('open', base + path);
    await cli('press', 'Control+k');
    await run(`const i = document.querySelector('dialog input'); i.value = 'upload link'; i.dispatchEvent(new Event('input'));`);
    const first = await settled(`return document.querySelector('dialog li a')?.href`);
    check(`search on ${path}`, () => assert.match(first ?? 'nothing', /\/docs\/(files|images)\//));
    await cli('press', 'ArrowDown');
    const at = await run(`return document.activeElement === document.querySelector('dialog li a')`);
    check('search, arrow', () => assert.ok(at));
  }
  await run(`document.querySelector('dialog li a').click()`);
  const there = await settled(`return document.querySelector('article') && location.pathname`);
  check('search, a result', () => assert.match(there ?? '', /docs\/(files|images)\/$/));

  await cli('open', `${base}/docs/getting-started/`);
  await run(`navigator.clipboard.writeText = async (t) => { window.copied = t; }; document.querySelector('[data-copy]').click();`);
  const copied = await settled(`return window.copied && [copied, document.querySelector('[data-copy]').textContent]`);
  check('copy', () => assert.deepEqual([copied?.[0].startsWith('mkdir chat\ncd chat\n'), copied?.[1]], [true, 'Copied']));

  await run(`document.querySelector('[data-look]').click()`);
  await cli('open', `${base}/docs/files/`);
  const page = await run(`return getComputedStyle(document.documentElement).backgroundColor`);
  check('the look stays', () => assert.equal(page, 'rgb(8, 11, 17)'));

  // The place in the outline follows, and the list of pages shows the one that is open.
  await cli('open', `${base}/docs/reference/svelte/`);
  const list = await run(`const a = document.querySelector('#all-pages [aria-current]').getBoundingClientRect(); return a.top > 0 && a.bottom < innerHeight`);
  check('list of pages', () => assert.ok(list, 'the open page is out of sight'));
  await run(`document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight)`);
  const last = await settled(`return [...document.querySelectorAll('[data-outline] a')].at(-1).hasAttribute('aria-current')`);
  check('outline', () => assert.ok(last));

  await cli('set', 'viewport', '360', '780');
  const open = () => run(`return document.getElementById('all-pages').checkVisibility()`);
  const was = [await open()];
  for (const b of ['.open', '.shut']) { await run(`document.querySelector('${b}').click()`); was.push(await open()); }
  check('menu', () => assert.deepEqual(was, [false, true, false]));
});

const live = () => browser('live', async ({ cli, run, check }) => {
  await cli('open', `${base}/`);
  await new Promise((r) => setTimeout(r, 500));
  const seen = await run(`const ticked = () => [...document.querySelectorAll('.pages section')].map((s) => s.querySelectorAll('[aria-pressed=true]').length); const before = ticked(); document.querySelectorAll('.pages section')[1].querySelectorAll('button')[1].click(); await new Promise((r) => setTimeout(r, 1300)); return [before, ticked()];`);
  check('a tick reaches every page', () => assert.deepEqual(seen, [[1, 1, 1], [2, 2, 2]]));
});

await Promise.all([...looks, keyboard, tools, live].map((f) => f()));
web.close();
for (const f of failures) console.log(`FAIL ${f}`);
process.exitCode = failures.length ? 1 : 0;
