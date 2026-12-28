// Creates an app with the command line tools, deploys it to a server and uses it, as someone would do by hand.
// usage: node app-smoke.mjs CLI.js SERVER [EXPECTED_VERSION]
// CLI.js is the entry of the pbvex command, SERVER the server binary or the JavaScript launcher of @pbvex/server.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [cli, server, version] = process.argv.slice(2);
if (!server) throw new Error('usage: app-smoke.mjs CLI.js SERVER [EXPECTED_VERSION]');
const command = server.endsWith('.js') ? [process.execPath, path.resolve(server)] : [path.resolve(server)];
const app = await mkdtemp(path.join(tmpdir(), 'pbvex-app-'));
const data = path.join(app, 'data');
const run = (file, args) => execFileSync(file, args, { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 120_000 });
const pbvex = (...args) => run(process.execPath, [path.resolve(cli), ...args]);
const step = (text) => console.log(`- ${text}`);

const port = await new Promise((resolve) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});
const url = `http://127.0.0.1:${port}`;

let child;
async function start() {
  child = spawn(command[0], [...command.slice(1), '--dir', data, 'serve', '--admin-ui', '--http', `127.0.0.1:${port}`], { cwd: app, stdio: 'inherit' });
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) throw new Error(`The server ended with ${child.exitCode}`);
    if (await fetch(`${url}/api/health`).then((r) => r.ok, () => false)) return;
    await sleep(100);
  }
  throw new Error('The server did not start');
}
async function stop() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const ended = new Promise((resolve) => child.once('exit', resolve));
  child.kill('SIGTERM');
  await ended;
}
async function post(route, body, headers = {}) {
  const response = await fetch(url + route, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const json = await response.json();
  assert.ok(response.ok, `${route}: ${response.status} ${JSON.stringify(json)}`);
  return json;
}

const messages = (suffix) => `import { internalMutation, mutation, query } from './_generated/server.js';
import { v } from 'pbvex/values';
export const list = query({
  args: {}, returns: v.array(v.string()),
  handler: async (ctx) => (await ctx.db.query('messages').collect()).map((row) => row.body + '${suffix}'),
});
export const send = mutation({ args: { body: v.string() }, returns: v.id('messages'), handler: (ctx, args) => ctx.db.insert('messages', args) });
export const clean = internalMutation({ args: {}, returns: v.null(), handler: async () => null });
`;

try {
  const reported = run(command[0], [...command.slice(1), '--version']);
  if (version) assert.ok(reported.includes(version), `expected version ${version}, got ${reported}`);
  step(`server: ${reported.trim()}`);

  pbvex('init', '--no-scripts');
  await rm(path.join(app, 'pbvex/_generated'), { recursive: true });
  await writeFile(path.join(app, 'pbvex/messages.ts'), messages(''));
  await writeFile(path.join(app, 'pbvex/crons.ts'), `import { cronJobs } from 'pbvex/server';
import { internal } from './_generated/api.js';
const crons = cronJobs();
crons.cron('clean', '0 2 * * *', internal.messages.clean);
export default crons;
`);
  await mkdir(path.join(app, 'pbvex/components/counter'), { recursive: true });
  await writeFile(path.join(app, 'pbvex/components/counter/component.ts'), `import { defineComponent, defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';
export const counter = defineComponent({ modulePaths: ['store.ts'], schema: defineSchema({ entries: defineTable({ value: v.string() }) }) });
`);
  await writeFile(path.join(app, 'pbvex/components/counter/store.ts'), `import { defineComponentFns } from 'pbvex/server';
import { v } from 'pbvex/values';
import { counter } from './component.js';
export const add = defineComponentFns(counter).mutation({
  args: { value: v.string() }, returns: v.id('entries'),
  handler: (ctx, args) => ctx.db.insert('entries', { value: args.value }),
});
`);
  step('created an app');

  run(command[0], [...command.slice(1), '--dir', data, 'superuser', 'create', 'smoke@example.com', 'smoke-password']);
  await start();
  const dashboard = await (await fetch(`${url}/_/`)).text();
  const script = /(?:src|href)="([^"]+\.js)"/.exec(dashboard)?.[1];
  assert.ok(script, `the server has no dashboard: ${dashboard.slice(0, 500)}`);
  assert.equal((await fetch(new URL(script, `${url}/_/`))).status, 200);
  const { token } = await post('/api/collections/_superusers/auth-with-password', { identity: 'smoke@example.com', password: 'smoke-password' });
  const target = ['--url', url, '--token', token];
  assert.match(pbvex('deploy', ...target), /Deployed /);
  // Nobody ran codegen: deploying does it.
  assert.match(await readFile(path.join(app, 'pbvex/_generated/api.ts'), 'utf8'), /"add": .*"value": string/);
  const { manifest } = JSON.parse((pbvex('build', ...target), await readFile(path.join(app, '.pbvex/dist/artifact.json'), 'utf8')));
  const names = Object.fromEntries(manifest.functions.map((fn) => [fn.exportName, fn.name]));
  const call = async (name, args = {}) => (await post('/api/pbvex/call', { name: names[name], args })).result;
  await call('send', { body: 'hello' });
  assert.deepEqual(await call('list'), ['hello']);
  assert.match(await call('add', { value: 'one' }), /^pbv2\./);
  step('deployed it and called a query, a mutation and a component');

  await writeFile(path.join(app, 'pbvex/messages.ts'), messages('!'));
  pbvex('deploy', ...target);
  assert.deepEqual(await call('list'), ['hello!']);
  assert.match(pbvex('rollback', ...target), /Active deployment: /);
  assert.deepEqual(await call('list'), ['hello']);
  step('deployed a change and rolled it back');

  await stop();
  await start();
  assert.deepEqual(await call('list'), ['hello']);
  step('found the data again after a restart');
  console.log(`App smoke test passed on ${process.platform}-${process.arch}.`);
} finally {
  await stop();
  await rm(app, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
