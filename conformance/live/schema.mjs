// Changes a schema step by step with the real command line tools, and checks what happens to the documents.
// usage: PBVEX_REPO=… node schema.mjs SERVER             with SQLite
//        PBVEX_REPO=… PBVEX_DATABASE_URL=… node schema.mjs SERVER    with an empty Postgres or Turso database
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const server = resolve(process.argv[2]), repo = resolve(process.env.PBVEX_REPO);
const work = mkdtempSync(join(tmpdir(), 'pbvex-schema-')), app = join(work, 'app'), dir = join(work, 'data');
mkdirSync(join(app, 'pbvex/migrations'), { recursive: true });
mkdirSync(join(app, 'node_modules'));
symlinkSync(join(repo, 'packages/pbvex'), join(app, 'node_modules/pbvex'));
writeFileSync(join(app, 'package.json'), '{"name":"t","private":true,"type":"module"}\n');
writeFileSync(join(app, 'tsconfig.json'), '{"compilerOptions":{"strict":true,"target":"ES2022","module":"NodeNext","moduleResolution":"NodeNext","noEmit":true,"skipLibCheck":true},"include":["pbvex"]}\n');
writeFileSync(join(app, 'pbvex/pbvex.config.ts'), "export default { targets: { local: { url: 'http://127.0.0.1:8090' } } };\n");

let failed = 0, token, running;
const check = (what, good, seen) => { if (!good) failed++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${good || seen === undefined ? '' : `  ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`); };
const same = (what, seen, want) => check(what, JSON.stringify(seen) === JSON.stringify(want), seen);
const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const url = `http://127.0.0.1:${port}`;
const post = async (path, body) => { const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: token } : {}) }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };

function write(shape, index = '') {
  writeFileSync(join(app, 'pbvex/schema.ts'), `import { defineSchema, defineTable } from 'pbvex/server';\nimport { v } from 'pbvex/values';\nexport default defineSchema({ notes: defineTable({ ${shape} })${index} });\n`);
  writeFileSync(join(app, 'pbvex/notes.ts'), `import { query, mutation } from 'pbvex/server';\nimport { v } from 'pbvex/values';
export const list = query({ args: {}, returns: v.any(), handler: async (ctx: any) => await ctx.db.query('notes').take(50) });
export const add = mutation({ args: { d: v.any() }, returns: v.null(), handler: async (ctx: any, x: any) => { await ctx.db.insert('notes', x.d); return null; } });
${index ? `export const sorted = query({ args: {}, returns: v.any(), handler: async (ctx: any) => (await ctx.db.query('notes').withIndex('${index.match(/'(\w+)'/)[1]}').take(50)).map((d: any) => d.title ?? d.name) });\n` : ''}`);
}
const cli = (...a) => { const r = spawnSync('node', [join(repo, 'packages/pbvex/dist/cli/index.js'), ...a], { cwd: app, env: { ...process.env, PBVEX_DATABASE_URL: '', PBVEX_TOKEN: token }, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() }; };
let names = {};
const deploy = () => {
  const built = cli('build'); if (!built.ok) throw new Error(built.out);
  const r = cli('deploy', '--url', url);
  if (r.ok) names = Object.fromEntries(JSON.parse(readFileSync(join(app, '.pbvex/dist/artifact.json'), 'utf8')).manifest.functions.map((f) => [f.exportName, f.name]));
  return r;
};
const call = (name, args = {}) => post('/api/pbvex/call', { name: names[name], args });
const list = async () => (await call('list')).result?.map(({ _id, _creationTime, ...d }) => d);

try {
  spawnSync(server, ['superuser', 'upsert', 'root@example.com', '-', '--dir', dir], { input: 'password1234' });
  running = spawn(server, ['serve', '--http', `127.0.0.1:${port}`, '--dir', dir], { stdio: 'ignore' });
  for (let i = 0; i < 200 && !(await fetch(url + '/api/health').then((r) => r.ok, () => false)); i++) await sleep(50);
  ({ token } = await post('/api/collections/_superusers/auth-with-password', { identity: 'root@example.com', password: 'password1234' }));

  write('title: v.string(), old: v.optional(v.string())');
  const first = deploy(); check('first deployment', first.ok, first.out);
  await call('add', { d: { title: ' one ' } }); await call('add', { d: { title: 'two', old: 'x' } });

  write('title: v.string(), old: v.optional(v.string()), note: v.optional(v.string())');
  check('an optional field can be added', deploy().ok); same('  documents stay', await list(), [{ title: ' one ' }, { old: 'x', title: 'two' }]);

  const v3 = "title: v.string(), old: v.optional(v.string()), note: v.optional(v.string()), state: v.defaulted(v.string(), 'open')";
  write(v3, ".index('by_title', ['title'])");
  check('a field with a default and an index can be added', deploy().ok);
  const third = [{ state: 'open', title: ' one ' }, { old: 'x', state: 'open', title: 'two' }];
  same('  documents have the default', await list(), third); same('  the index has them', (await call('sorted')).result, [' one ', 'two']);

  write(v3 + ', rank: v.number()', ".index('by_title', ['title'])");
  check('a required field is refused without a migration', !deploy().ok); same('  documents stay', await list(), third);
  write("title: v.string(), note: v.optional(v.string()), state: v.defaulted(v.string(), 'open')");
  check('removing a field with data is refused', !deploy().ok); same('  documents stay', await list(), third);

  const v6 = "name: v.string(), note: v.optional(v.string()), state: v.defaulted(v.string(), 'open'), rank: v.number()";
  write(v6, ".index('by_rank', ['rank'])");
  const migration = (up) => writeFileSync(join(app, 'pbvex/migrations/1_rename.ts'), `import { defineMigration } from 'pbvex/server';\nimport { v } from 'pbvex/values';\nexport default defineMigration({ id: '1_rename', table: 'notes', mode: 'transactional', from: v.object({ ${v3} }), to: v.object({ ${v6} }), up: ${up}, down: (n) => ({ title: n.name, state: n.state }) });\n`);
  migration("(o, ctx) => { if (o.title === 'two') ctx.fail('no'); return { name: o.title, state: o.state, rank: 1 }; }");
  check('a migration that fails on a document is refused', !deploy().ok); same('  documents stay', await list(), third);
  migration('(o) => ({ name: o.title.trim(), state: o.state, rank: 10 - o.title.length })');
  const sixth = deploy(); check('a migration renames, adds and removes', sixth.ok, sixth.out);
  same('  documents are changed', await list(), [{ name: 'one', rank: 5, state: 'open' }, { name: 'two', rank: 7, state: 'open' }]);
  await call('add', { d: { name: 'three', rank: 6 } });
  same('  the new index sorts them', (await call('sorted')).result, ['one', 'three', 'two']);
  check('  documents in the old shape are refused', (await call('add', { d: { title: 'bad' } })).status !== 200);

  const { deployments } = await (await fetch(url + '/api/pbvex/deployments', { headers: { authorization: token } })).json().then((j) => ({ deployments: Array.isArray(j) ? j : j.deployments ?? j.items ?? [] }));
  const active = deployments.find((d) => d.active || d.status === 'active' || d.state === 'active');
  const back = await post(`/api/pbvex/deployments/${active?.deploymentId ?? active?.id}/rollback`, {});
  check('a rollback goes back', back.status === 200, back);
  same('  documents are changed back', (await post('/api/pbvex/call', { name: names.list, args: {} })).result?.map(({ _id, _creationTime, ...d }) => d), [{ state: 'open', title: 'one' }, { state: 'open', title: 'two' }, { state: 'open', title: 'three' }]);
} catch (e) { failed++; console.log('FAIL', e.stack); } finally {
  running?.kill(); if (running && running.exitCode === null) await new Promise((ok) => running.once('exit', ok));
  rmSync(work, { recursive: true, force: true });
}
console.log(failed ? `${failed} checks failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
