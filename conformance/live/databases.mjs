// Checks what depends on the database: snapshots, conflicts, waiting, limits, and several servers at once.
// usage: PBVEX_REPO=… node databases.mjs SERVER             with SQLite
//        PBVEX_REPO=… PBVEX_DATABASE_URL=… node databases.mjs SERVER    with an empty Postgres database
// SECONDS sets how long each measurement takes (default 5). Exits with 1 when something is wrong.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const server = resolve(process.argv[2]);
const seconds = Number(process.env.SECONDS ?? 5);
const remote = Boolean(process.env.PBVEX_DATABASE_URL);
const work = mkdtempSync(join(tmpdir(), 'pbvex-databases-'));
const long = (word) => word + 'x'.repeat(60 - word.length);

mkdirSync(join(work, 'app/pbvex'), { recursive: true });
writeFileSync(join(work, 'app/pbvex/pbvex.config.ts'), "export default { targets: { local: { url: 'http://127.0.0.1:8090' } } };\n");
writeFileSync(join(work, 'app/pbvex/schema.ts'), `import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';
export default defineSchema({
  a: defineTable({ n: v.number() }), b: defineTable({ n: v.number() }), counters: defineTable({ n: v.number() }),
  items: defineTable({ name: v.string(), n: v.number(), other: v.optional(v.number()) }).index('by_name', ['name']),
  ${long('table')}: defineTable({ name: v.string(), n: v.number() }).index('${long('first')}', ['n']).index('${long('first')}2', ['name']),
});
`);
writeFileSync(join(work, 'app/pbvex/t.ts'), `import { mutation, query } from 'pbvex/server';
import { v } from 'pbvex/values';
/** Both tables always hold the same number, because one transaction writes both. */
export const bump = mutation({ args: { n: v.number() }, returns: v.null(), handler: async (ctx: any, x: any) => {
  for (const t of ['a', 'b']) { const d = await ctx.db.query(t).first(); if (d) await ctx.db.patch(d._id, { n: x.n }); else await ctx.db.insert(t, { n: x.n }); }
  return null; } });
export const both = query({ args: { wait: v.number() }, returns: v.any(), handler: async (ctx: any, x: any) => {
  const a = await ctx.db.query('a').first(); if (x.wait) await new Promise((ok) => setTimeout(ok, x.wait)); const b = await ctx.db.query('b').first(); return [a?.n, b?.n]; } });
export const count = mutation({ args: { careless: v.boolean() }, returns: v.any(), handler: async (ctx: any, x: any) => {
  const add = async () => { const d = await ctx.db.query('counters').first(); if (d) await ctx.db.patch(d._id, { n: d.n + 1 }); else await ctx.db.insert('counters', { n: 1 }); };
  if (!x.careless) { await add(); return true; }
  try { await add(); return true; } catch { return false; } } });
export const total = query({ args: {}, returns: v.any(), handler: async (ctx: any) => (await ctx.db.query('counters').collect()).map((d: any) => d.n) });
export const add = mutation({ args: { name: v.string(), n: v.number() }, returns: v.any(), handler: async (ctx: any, x: any) => await ctx.db.insert('items', x) });
export const find = query({ args: { op: v.string(), by: v.number(), want: v.number() }, returns: v.any(), handler: async (ctx: any, x: any) =>
  (await ctx.db.query('items').filter((q: any) => q.eq(q[x.op](q.field('n'), x.by), x.want)).collect()).map((d: any) => d.n).sort((p: number, r: number) => p - r) });
export const names = query({ args: { name: v.string() }, returns: v.any(), handler: async (ctx: any, x: any) =>
  (await ctx.db.query('items').withIndex('by_name', (q: any) => q.eq('name', x.name)).collect()).map((d: any) => d.name) });
export const longNames = mutation({ args: {}, returns: v.any(), handler: async (ctx: any) => { await ctx.db.insert('${long('table')}', { name: 'z', n: 1 });
  return (await ctx.db.query('${long('table')}').withIndex('${long('first')}2', (q: any) => q.eq('name', 'z')).collect()).length; } });
`);
const built = spawnSync('node', [join(process.env.PBVEX_REPO, 'packages/pbvex/dist/cli/index.js'), 'build'], { cwd: join(work, 'app'), encoding: 'utf8' });
if (built.status !== 0) { console.error(built.stdout + built.stderr); rmSync(work, { recursive: true, force: true }); process.exit(1); }
const artifact = JSON.parse(readFileSync(join(work, 'app/.pbvex/dist/artifact.json'), 'utf8'));
const fn = Object.fromEntries(artifact.manifest.functions.map((f) => [f.exportName, f.name]));

let failed = 0, logs;
const check = (what, good, seen) => { if (!good) failed++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${seen === undefined ? '' : `  ${typeof seen === 'string' ? seen : JSON.stringify(seen)}`}`); };
const running = [];
const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

async function start(dir) {
  const port = await freePort(), url = `http://127.0.0.1:${port}`;
  const log = [];
  const process_ = spawn(server, ['serve', '--http', `127.0.0.1:${port}`, '--dir', join(work, dir), '--queryTimeout', '6', '--storageCleanupInterval', '1s']);
  for (const s of [process_.stdout, process_.stderr]) s.on('data', (d) => log.push(String(d)));
  running.push(process_);
  for (let i = 0; ; i++) {
    if (await fetch(url + '/api/health').then((r) => r.ok, () => false)) break;
    if (i > 200 || process_.exitCode !== null) throw new Error(`the server didn't start: ${log.join('')}`);
    await sleep(50);
  }
  const post = async (path, body, token) => {
    const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: token } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, ...(await r.json().catch(() => ({}))) };
  };
  return { url, post, log, process: process_, call: (name, args = {}) => post('/api/pbvex/call', { name: fn[name], args }) };
}

/** Runs `each` in `width` loops until the time is over, and gives how many runs there were in a second. */
async function during(width, each) {
  const begin = Date.now(), end = begin + seconds * 1000; let runs = 0;
  await Promise.all(Array.from({ length: width }, async (_, i) => { while (Date.now() < end) { await each(i); runs++; } }));
  return Math.round((runs * 1000) / (Date.now() - begin));
}

/** Follows `total` on a server, and gives the values that arrive. */
async function follow(s) {
  const seen = [], stop = new AbortController();
  const id = createHash('sha256').update(`v1:${fn.total}:{}`).digest('hex');
  const r = await fetch(s.url + '/api/pbvex/realtime', { method: 'POST', signal: stop.signal, headers: { accept: 'text/event-stream', 'content-type': 'application/json' }, body: JSON.stringify({ id, path: fn.total, args: {} }) });
  (async () => { let rest = ''; for await (const part of r.body.pipeThrough(new TextDecoderStream())) { rest += part; const lines = rest.split('\n'); rest = lines.pop(); for (const l of lines) if (l.startsWith('data:')) { const e = JSON.parse(l.slice(5)).data; if (e?.op === 'message') seen.push(JSON.stringify(e.payload)); } } })().catch(() => {});
  return { seen, stop: () => stop.abort() };
}
const until = async (test, ms) => { const begin = Date.now(); while (Date.now() - begin < ms) { if (test()) return Date.now() - begin; await sleep(10); } return -1; };

try {
  const made = spawnSync(server, ['superuser', 'upsert', 'root@example.com', '-', '--dir', join(work, 'one')], { input: 'password1234', encoding: 'utf8' });
  if (made.status !== 0) throw new Error(made.stderr);
  // The directory can have the files of a SQLite database that was used before.
  const strange = join(work, 'one/files', `pbv_${'a'.repeat(32)}`);
  if (remote) { mkdirSync(strange, { recursive: true }); writeFileSync(join(strange, 'blob'), 'older'); }
  const s = await start('one'); logs = s.log;
  const { token } = await s.post('/api/collections/_superusers/auth-with-password', { identity: 'root@example.com', password: 'password1234' });
  const { deploymentId } = await s.post('/api/pbvex/deployments', artifact, token);
  const active = await s.post(`/api/pbvex/deployments/${deploymentId}/activate`, { atomic: true }, token);
  check('deploys', active.status === 200, active.status === 200 ? undefined : active);

  // Snapshots.
  let n = 0, reads = 0; const torn = [];
  await s.call('bump', { n: 0 });
  await Promise.all([during(1, () => s.call('bump', { n: ++n })), during(3, async () => { const { result, ...rest } = await s.call('both', { wait: 0 }); reads++; if (!result) torn.push(rest); else if (result[0] !== result[1]) torn.push(result); })]);
  check('a query sees one moment', torn.length === 0, { writes: n, reads, torn: torn.length, first: torn[0] });

  // Queries that wait, more of them than any pool has, and what they do to others.
  // A database with one session runs them one after another.
  const crowd = process.env.ONE_SERVER ? 3 : 20;
  const slow = Array.from({ length: crowd }, () => s.call('both', { wait: 1500 }));
  await sleep(300);
  const before = Date.now(); const written = await s.call('bump', { n: 1000000 }); const took = Date.now() - before;
  const answers = await Promise.all(slow);
  check('waiting queries keep their moment', answers.every((x) => x.result && x.result[0] === x.result[1]), answers.find((x) => !x.result || x.result[0] !== x.result[1]));
  check(`a mutation gets through while ${crowd} queries wait`, written.status === 200, `${took} ms`);
  const late = await Promise.all(Array.from({ length: 24 }, () => s.call('both', { wait: 60000 })));
  check('queries end at their deadline', late.every((x) => x.status !== 200), late[0].message ?? late[0].code);
  const after = Date.now(); const again = await Promise.all(Array.from({ length: 24 }, () => s.call('both', { wait: 0 })));
  check('and leave nothing behind', again.every((x) => x.result?.[0] === 1000000), `${Date.now() - after} ms`);

  // Arithmetic.
  for (const x of [-7, -6, 5, 7, 7.5]) await s.call('add', { name: 'math', n: x });
  for (const [op, by, want, expected] of [['div', 2, 3.5, [7]], ['div', 2, 3, []], ['div', 2, -3.5, [-7]], ['mod', 2, 1, [5, 7]], ['mod', 2, -1, [-7]], ['mod', -2, 1, [5, 7]], ['mod', 2, 1.5, [7.5]], ['mod', 2.5, 2, [7]], ['mul', 0.5, 3.75, [7.5]]]) {
    const { result, message } = await s.call('find', { op, by, want }); check(`n ${op} ${by} = ${want}`, JSON.stringify(result) === JSON.stringify(expected), result ?? message);
  }

  // Text and limits.
  const odd = 'nul \0 \u{1f600} \\u0000 "q"';
  await s.call('add', { name: odd, n: 99 });
  check('keeps unusual text', (await s.call('names', { name: odd })).result?.[0] === odd);
  check('filters documents beside it', JSON.stringify((await s.call('find', { op: 'add', by: 1, want: 100 })).result) === '[99]');
  const big = await s.call('add', { name: 'y'.repeat(5000), n: 1 });
  // Clients get no details of failures, so the reason is in the log.
  check('long indexed values are kept or refused with a reason', big.status === 200 || (await until(() => /by_name.*too long/.test(s.log.join('')), 2000)) >= 0, big.status === 200 ? undefined : big.message);
  const named = await s.call('longNames'); check('long names of tables and indexes', named.result === 1, named.message);

  // Conflicts.
  let counted = 0; const wrong = [];
  const hot = await during(20, async (i) => { const x = await s.call('count', { careless: i % 2 === 0 }); if (x.result === true) counted++; else wrong.push(x); });
  const { result: totals } = await s.call('total');
  check('a counter that everybody changes is exact', totals?.length === 1 && totals[0] === counted, { counted, totals, perSecond: hot, refused: wrong.length, first: wrong[0]?.message ?? wrong[0] });
  check('no change is refused or caught halfway', wrong.length === 0, wrong.length ? wrong.length : undefined);

  // Speed.
  const errors = []; const note = (x) => { if (x.status !== 200) errors.push(x.message); };
  console.log('     queries per second', await during(32, async () => note(await s.call('names', { name: 'math' }))));
  console.log('     inserts per second', await during(32, async (i) => note(await s.call('add', { name: `w${i}`, n: i }))));
  check('no errors under load', errors.length === 0, errors[0]);

  // Live queries.
  const mine = await follow(s); await until(() => mine.seen.length > 0, 3000);
  await s.call('count', { careless: false }); const now = JSON.stringify((await s.call('total')).result);
  check('live queries follow', (await until(() => mine.seen.includes(now), 3000)) >= 0); mine.stop();

  if (remote && !process.env.ONE_SERVER) {
    const others = await Promise.all([start('two'), start('three')]);
    const [other] = others;
    check('a second server has the data', JSON.stringify((await other.call('total')).result) === now);
    const far = await follow(other); await until(() => far.seen.length > 0, 3000);
    await s.call('count', { careless: false }); const next = JSON.stringify((await s.call('total')).result);
    const delay = await until(() => far.seen.includes(next), 8000);
    check('live queries on another server follow', delay >= 0 && delay < 1000, `${delay} ms`); far.stop();
    let sum = 0; const [start_] = (await s.call('total')).result;
    const servers = [s, ...others];
    const rate = await during(24, async (i) => { if ((await servers[i % 3].call('count', { careless: false })).result === true) sum++; });
    const [end_] = (await other.call('total')).result;
    check('three servers count exactly', end_ - start_ === sum, { sum, got: end_ - start_, perSecond: rate });
  }
  if (remote) check('files of another database are left alone', existsSync(join(strange, 'blob')) && /doesn't know/.test(s.log.join('')));
  const spoken = running.length && s.log.join('').match(/postgres(ql)?:\/\/\S+/);
  check('the log has no database address', !spoken);
} catch (e) { failed++; console.log('FAIL', e.stack); } finally {
  if (failed && logs) for (const l of logs.join('').split('\n').filter((l) => /error|warn/i.test(l) && !l.includes('deadline exceeded')).slice(-15)) console.log('     log:', l.slice(0, 500));
  for (const p of running) p.kill();
  await Promise.all(running.map((p) => p.exitCode !== null || new Promise((ok) => p.once('exit', ok))));
  rmSync(work, { recursive: true, force: true });
}
console.log(failed ? `${failed} checks failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
