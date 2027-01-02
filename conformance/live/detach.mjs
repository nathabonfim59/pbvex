// Checks that a detached copy of a server's data shares no sessions, jobs or administrators with the original.
// usage: node detach.mjs SERVER_BINARY [EMPTY_DATABASE_URL]   (the copy goes into that database)
// It waits for the start of a minute, so it takes up to one.
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [binary, database = ''] = process.argv.slice(2);
if (!binary) { console.error('usage: node detach.mjs SERVER_BINARY [EMPTY_DATABASE_URL]'); process.exit(2); }
const artifact = JSON.parse(readFileSync(new URL('../app/artifact.json', import.meta.url), 'utf8'));
const nameOf = (end) => artifact.manifest.functions.find((f) => `${f.modulePath.replace(/^pbvex\/|\.ts$/g, '')}.${f.exportName}` === end).name;
let wrong = 0;
const same = (what, got, want) => { const fine = JSON.stringify(got) === JSON.stringify(want); if (!fine) wrong++; console.log(fine ? `ok   ${what}` : `FAIL ${what}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`); };
const freePort = () => new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });

const work = mkdtempSync(join(tmpdir(), 'pbvex-detach-'));
const clean = { ...process.env }; delete clean.PBVEX_DATABASE_URL;
const run = (env, ...args) => execFileSync(binary, args, { env, encoding: 'utf8' });
const children = [];
async function serve(dir, env = clean) {
  const port = await freePort();
  const child = spawn(binary, ['serve', '--http', `127.0.0.1:${port}`, '--dir', dir, '--publicDir', join(work, 'none')], { env, stdio: 'ignore' });
  children.push(child);
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) { try { if ((await fetch(`${url}/api/health`)).ok) break; } catch { /* not yet */ } if (i > 200) throw new Error('the server does not start'); await sleep(50); }
  const ask = async (method, path, body, token) => { const r = await fetch(url + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) }); const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* no JSON */ } return { status: r.status, json }; };
  const signIn = (group, identity) => ask('POST', `/api/collections/${group}/auth-with-password`, { identity, password: 'password1234' });
  // Only whoever is signed in gets a new session.
  return { ask, signIn, knows: async (group, token) => (await ask('POST', `/api/collections/${group}/auth-refresh`, {}, token)).status === 200, jobs: async (token, status) => (await ask('GET', `/api/pbvex/jobs?status=${status}`, undefined, token)).json.items };
}

try {
  const [first, backup, second, third] = ['first', 'backup', 'second', 'third'].map((n) => join(work, n));
  run(clean, 'superuser', 'create', 'root@example.com', 'password1234', '--dir', first);
  const a = await serve(first);
  const root = (await a.signIn('_superusers', 'root@example.com')).json.token;
  const app = structuredClone(artifact);
  app.manifest.deploymentId = 'dep_minute';
  app.manifest.cronJobs = [{ name: 'each-minute', schedule: '* * * * *', functionName: nameOf('things.later'), args: { ms: 1, text: 'from cron' } }];
  await a.ask('POST', '/api/pbvex/deployments', app, root);
  same('the app is active', (await a.ask('POST', '/api/pbvex/deployments/dep_minute/activate', { atomic: true }, root)).status, 200);
  await a.ask('POST', '/api/collections/users/records', { email: 'ann@example.com', password: 'password1234', passwordConfirm: 'password1234' });
  const ann = (await a.signIn('users', 'ann@example.com')).json.token;
  same('the original knows its people', [await a.knows('users', ann), await a.knows('_superusers', root)], [true, true]);

  run(clean, 'export', backup, '--dir', first);
  const there = database ? { ...clean, PBVEX_DATABASE_URL: database } : clean;
  for (const [dir, env] of [[second, there], [third, clean]]) {
    run(env, 'restore', backup, '--dir', dir);
    console.log(run(env, 'detach', '--dir', dir).trim());
    run(env, 'superuser', 'create', 'new@example.com', 'password1234', '--dir', dir);
  }
  run(clean, 'crons', 'on', '--dir', third);
  same('detach wants the copy to be named', spawnSync(binary, ['detach'], { env: clean, cwd: work }).status, 1);
  same('detach makes no new data', spawnSync(binary, ['detach', '--dir', join(work, 'nothing')], { env: clean }).status, 1);

  const [b, c] = [await serve(second, there), await serve(third)];
  const minute = Math.floor(Date.now() / 60000);
  same('sessions of the original are not good on the copy', [await b.knows('users', ann), await b.knows('_superusers', root)], [false, false]);
  const onCopy = await b.signIn('users', 'ann@example.com');
  same('people sign in on the copy with their password', onCopy.status, 200);
  const boss = (await b.signIn('_superusers', 'new@example.com')).json.token;
  same('sessions of the copy are not good on the original', [await a.knows('users', onCopy.json.token), await a.knows('_superusers', boss)], [false, false]);
  same('old administrators are gone', (await b.signIn('_superusers', 'root@example.com')).status, 400);
  same('the original still knows its people', [await a.knows('users', ann), await a.knows('_superusers', root)], [true, true]);
  same('the copy has the app', (await b.ask('GET', '/api/pbvex/deployments', undefined, boss)).json.deployments.map((d) => [d.deploymentId, d.active]), [['dep_minute', true]]);

  while (Math.floor(Date.now() / 60000) === minute) await sleep(200);
  await sleep(3000);
  const since = (jobs) => jobs.filter((j) => Date.parse(j.scheduledAt) >= (minute + 1) * 60000).length > 0;
  const other = (await c.signIn('_superusers', 'new@example.com')).json.token;
  same('schedules run on the original, not on the copy, and again once they are on', [since(await a.jobs(root, '')), since(await b.jobs(boss, '')), since(await c.jobs(other, ''))], [true, false, true]);
} finally {
  for (const child of children) child.kill('SIGTERM');
  await sleep(1500);
  rmSync(work, { recursive: true, force: true });
}
console.log(wrong ? `${wrong} wrong` : 'all fine');
process.exit(wrong ? 1 : 0);
