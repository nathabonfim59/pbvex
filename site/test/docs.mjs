// Runs what the documentation tells its readers to run, with the packages and the server that come out of this
// repository.
//
// node test/docs.mjs PACKAGES            the pages that need no more than a directory
// node test/docs.mjs PACKAGES --system   self-hosting and backups. It changes /etc, /usr/local/bin and /var/lib,
//                                        so only use it on a machine that you throw away. Needs Caddy.
//
// PACKAGES is the directory with the packed npm packages, which scripts/pack-npm.sh makes. A registry in this
// script serves them as the latest version, and leads to npm for all others. It needs `agent-browser` on the path.
// DOCS_POSTGRES_URL is a Postgres database that may be emptied, and DOCS_S3_* a bucket: without them, those parts
// are skipped.
//
// The word after the language of a code block says what happens with it: a path is a file to write (`#up` replaces
// a part of one, `#tables` adds to one), `output` is what the commands before it printed, `dev` what `pbvex dev`
// printed, `server` keeps running, `fails` has to fail, `system` and `remote` belong to --system, `admin` gets a
// token, `code` and `mfa` get codes from emails, `vite`, `postgres`, `pglite`, `move`, `upgrade` and `import` are
// explained where they are run, and `example` is only shown.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createWebServer } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { deflateSync } from 'node:zlib';

const system = process.argv.includes('--system');
if (!process.argv[2]) { console.error('usage: node test/docs.mjs PACKAGES [--system]'); process.exit(2); }
const tarballs = resolve(process.argv[2]);
const top = mkdtempSync(join(tmpdir(), 'pbvex-docs-'));
const PASSWORD = 'correct horse battery';
const DATA = '.pbvex/dev/local/pb_data';

const freePort = () => new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const [port, testPort, pglitePort] = [await freePort(), await freePort(), await freePort()];
const url = `http://127.0.0.1:${port}`;
const here = (text) => text.replaceAll('8090', String(port)).replaceAll('8099', String(testPort)).replaceAll('5433', String(pglitePort));

// --- the packages ---
const local = new Map(readdirSync(tarballs).filter((f) => f.endsWith('.tgz')).map((f) => {
  const about = JSON.parse(execFileSync('tar', ['-xOzf', join(tarballs, f), 'package/package.json'], { encoding: 'utf8' }));
  return [about.name, { file: f, about }];
}));
assert.equal(local.size, 6, `six packages in ${tarballs}`);
const registry = createWebServer(async (q, r) => {
  const path = decodeURIComponent(q.url);
  const file = join(tarballs, path.slice('/-/'.length));
  if (path.startsWith('/-/') && existsSync(file)) return r.end(readFileSync(file));
  const mine = local.get(path.slice(1));
  if (!mine) return r.writeHead(302, { location: `https://registry.npmjs.org${q.url}` }).end();
  const public_ = await fetch(`https://registry.npmjs.org${q.url}`).then((x) => (x.ok ? x.json() : {}), () => ({}));
  const integrity = `sha512-${createHash('sha512').update(readFileSync(join(tarballs, mine.file))).digest('base64')}`;
  const { version } = mine.about;
  r.setHeader('content-type', 'application/json');
  r.end(JSON.stringify({ ...public_, name: mine.about.name, 'dist-tags': { ...public_['dist-tags'], latest: version }, versions: { ...public_.versions, [version]: { ...mine.about, dist: { tarball: `${registryUrl}/-/${mine.file}`, integrity } } } }));
});
await new Promise((done) => registry.listen(0, '127.0.0.1', done));
const registryUrl = `http://127.0.0.1:${registry.address().port}`;

mkdirSync(join(top, 'bin'));
const binary = join(top, 'bin/pbvex');
writeFileSync(binary, execFileSync('tar', ['-xOzf', join(tarballs, local.get('@pbvex/server').file), 'package/bin/linux-x64/pbvex'], { maxBuffer: 1 << 28 }));
chmodSync(binary, 0o755);
const env = { ...process.env, PATH: `${join(top, 'bin')}:${process.env.PATH}`, npm_config_registry: registryUrl, npm_config_cache: join(top, 'npm'), npm_config_update_notifier: 'false', npm_config_fund: 'false', npm_config_audit: 'false', NO_COLOR: '1' };

let cwd = top;
let server;
let printed = '';
let changed = false;
const counts = {};
const children = new Set();

function run(code, vars = {}) {
  const child = spawn('bash', ['-c', code], { cwd, env: { ...env, ...vars }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.log = '';
  child.stdout.on('data', (b) => { child.log += b; });
  child.stderr.on('data', (b) => { child.log += b; });
  children.add(child);
  child.once('close', () => { child.over = true; children.delete(child); });
  return child;
}
async function end(child) {
  if (!child || child.over) return;
  const gone = new Promise((done) => child.once('close', done));
  try { process.kill(-child.pid, 'SIGTERM'); } catch { /* it is gone */ }
  const hard = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* it is gone */ } }, 8000);
  await gone;
  clearTimeout(hard);
}

/** Runs commands as a shell would, one after the other, and stays in the directory that they end in. */
async function sh(code, { fails = false, vars = {}, quiet = false } = {}) {
  await active();
  const at = join(top, 'cwd');
  const child = spawn('bash', ['-ec', `${code}\npwd > '${at}'`], { cwd, env: { ...env, ...vars }, stdio: ['pipe', 'pipe', 'pipe'] });
  child.stdin.on('error', () => {});
  child.stdin.end(`${PASSWORD}\n`);
  let out = '';
  child.stdout.on('data', (b) => { out += b; });
  child.stderr.on('data', (b) => { out += b; });
  const late = setTimeout(() => child.kill('SIGKILL'), 180_000);
  const status = await new Promise((done) => child.once('close', done));
  clearTimeout(late);
  if (!quiet) printed = out;
  if ((status !== 0) !== fails) throw new Error(`${fails ? 'did not fail' : `ended with ${status}`}: ${code}\n${out.slice(-3000)}`);
  if (!fails) cwd = readFileSync(at, 'utf8').trim();
  // `init` writes the address of the server too.
  const config = join(cwd, 'pbvex/pbvex.config.ts');
  if (existsSync(config)) { const old = readFileSync(config, 'utf8'); if (here(old) !== old) writeFileSync(config, here(old)); }
  return out;
}

/** Waits until `pbvex dev` has uploaded what is in pbvex/ now. */
async function active() {
  if (!changed || !server?.dev || server.over) return;
  changed = false;
  await sh('npx pbvex build', { quiet: true });
  const { deploymentId } = JSON.parse(readFileSync(join(cwd, '.pbvex/dist/artifact.json'), 'utf8')).manifest;
  const last = () => server.log.match(/Deployed dep_\w+/g)?.at(-1);
  await until(`the upload of ${deploymentId}`, () => last() === `Deployed ${deploymentId}`, 30_000).catch((e) => { throw new Error(`${e.message}\n${server.log.slice(-3000)}`); });
}

async function stop() {
  // `pbvex dev` leaves its token for the other commands, for this user only, and takes it away at the end.
  const left = server?.dev && !server.over && join(server.at, '.pbvex/dev/local/server.json');
  if (left) assert.equal(statSync(left).mode & 0o777, 0o600);
  if (left) assert.equal(readFileSync(join(server.at, '.pbvex/dev/.gitignore'), 'utf8'), '*\n');
  await end(server);
  if (left) assert.ok(!existsSync(left), 'the token of pbvex dev is still there');
  server = undefined;
}
async function start(code, vars = {}) {
  await stop();
  server = run(`exec env ${code}`, vars);
  server.dev = code.includes('pbvex dev');
  server.at = cwd;
  const mine = server;
  await until('the server', async () => {
    if (mine.over) throw new Error(`the server did not start: ${code}\n${mine.log}`);
    return (await fetch(`${url}/api/health`).then((r) => r.ok, () => false)) && (!mine.dev || /Deployed dep_/.test(mine.log));
  }, 30_000).catch((e) => { throw new Error(`${e.message}\n${mine.log.slice(-3000)}`); });
}
const DEV = 'npx pbvex dev';
const plain = () => here('PBVEX_DEV_DEPLOY_TOKEN=only-on-my-machine pbvex serve --http 127.0.0.1:8090 --dir ./pb_data');

export function blocks(page) {
  const text = readFileSync(new URL(`../docs/${page}.md`, import.meta.url), 'utf8');
  return { text, list: [...text.matchAll(/^```(\w+) ?(.*)\n([\s\S]*?)^```$/gm)].map(([, lang, what, code]) => ({ lang, what, code })) };
}

async function until(what, f, ms = 15_000) {
  for (const last = Date.now() + ms; ;) {
    const x = await f();
    if (x) return x;
    if (Date.now() > last) throw new Error(`never came: ${what}`);
    await sleep(100);
  }
}

async function follow(page, handle = {}) {
  let from = 0;
  for (const b of blocks(page).list) {
    const code = here(b.code);
    const kind = b.what || (b.lang === 'sh' ? 'run' : 'example');
    try {
      if (handle[kind]) await handle[kind](code);
      else if (kind === 'example') { /* only shown */ }
      else if (kind === 'run') await sh(code);
      else if (kind === 'fails') await sh(code, { fails: true });
      else if (kind === 'server') await start(code.trim());
      else if (kind === 'output') for (const line of code.trim().split('\n')) assert.ok(printed.includes(line.trim()), `"${line}" isn't in what was printed:\n${printed}`);
      else if (kind === 'dev') {
        await until(`"${code.trim()}" from pbvex dev`, () => server.log.slice(from).includes(code.trim())).catch((e) => { throw new Error(`${e.message}\n${server.log.slice(from)}`); });
        // The next change makes it right again, as the page says.
        changed = false;
      } else {
        const [path, part] = kind.split('#');
        if (!/[./]/.test(path)) throw new Error('nobody runs this');
        if (path.startsWith('/')) execFileSync('sudo', ['tee', path], { input: code, stdio: ['pipe', 'ignore', 'inherit'] });
        else {
          const file = path.includes('*') ? join(cwd, globSync(path, { cwd })[0]) : join(cwd, path);
          mkdirSync(dirname(file), { recursive: true });
          // The schema before it has to be active first, as it is for somebody who reads in between.
          if (path === 'pbvex/schema.ts' && !part) await active();
          from = server?.log?.length ?? 0;
          const old = part && readFileSync(file, 'utf8');
          if (part === 'tables') { assert.ok(old.endsWith('\n});\n'), old); writeFileSync(file, `${old.slice(0, -4)}${code}});\n`); }
          else if (part) { const at = old.indexOf(`  ${part}:`); assert.ok(at > 0, old); writeFileSync(file, `${old.slice(0, at)}${code}});\n`); }
          else writeFileSync(file, code);
          if (path === 'pbvex/pbvex.config.ts' && server?.dev) await start(DEV); // it reads this only then
          else if (path.startsWith('pbvex/')) changed = true;
        }
      }
    } catch (e) { throw new Error(`${page}, ${b.lang} ${kind}:\n${b.code}\n${e.stack}`); }
    const how = kind === 'example' ? 'only shown' : 'run or written';
    counts[how] = (counts[how] ?? 0) + 1;
  }
  if (existsSync(join(cwd, 'pbvex/schema.ts'))) await sh('npx pbvex typecheck', { quiet: true });
  console.log(`ok   ${page}`);
}

const ask = async (method, path, body, token) => {
  const r = await fetch(url + path, { method, headers: { connection: 'close', 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${text}`);
  return text && JSON.parse(text);
};
const admin = async (method, path, body) => ask(method, path.startsWith('/') ? path : `/api/pbvex/admin/${path}`, body, (await ask('POST', '/api/collections/_superusers/auth-with-password', { identity: 'you@example.com', password: PASSWORD })).token);

/** Runs a few lines with the client and the generated references of the app. */
async function client(code) {
  writeFileSync(join(cwd, 'check.ts'), `import { Client } from '@pbvex/client';\nimport { api } from '#pbvex/_generated/api';\nconst client = new Client('${url}');\n${code}`);
  return sh('node check.ts', { quiet: true });
}
const list = async (channel) => client(`console.log(await client.query(api.messages.list, { channel: '${channel}' }));`);

/** Runs a function that clients can't call, as the dashboard does. */
async function runInternal(module, name, args) {
  await active();
  const f = (await admin('GET', 'functions')).functions.find((x) => x.name.includes(`${module}_${name}`));
  return admin('POST', 'functions/run', { name: f.name, args });
}

/** A browser of its own for `f`. */
async function browser(name, f) {
  const cli = async (...args) => {
    const child = spawn('agent-browser', ['--session', `pbvex-docs-${process.pid}-${name}`, '--json', ...args], { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    child.stdout.on('data', (b) => { out += b; });
    await new Promise((done) => child.once('close', done));
    const answer = JSON.parse(out);
    if (!answer.success) throw new Error(`${args[0]}: ${answer.error}`);
    return answer.data;
  };
  const text = async () => (await cli('eval', 'document.body.innerText')).result;
  try { await f({ cli, text }); } catch (e) { throw new Error(`${e.message}\nThe page: ${await text().catch(() => '')}\n${JSON.stringify(await cli('errors').catch(() => ''))} ${JSON.stringify(await cli('console').catch(() => '')).slice(0, 1500)}`); } finally { await cli('close').catch(() => {}); }
}
/** Writes a message in a page, and waits for it to appear there. */
async function chat(name, address) {
  await browser(name, async ({ cli, text }) => {
    await until('the page', () => fetch(address).then((r) => r.ok, () => false), 30_000);
    await cli('open', address);
    // A page that is made on a server takes a moment until it listens.
    await until('the end of loading', async () => { const t = await text(); return t.includes('Send') && !t.includes('Loading'); });
    await sleep(500);
    await cli('fill', 'input', `from ${name}`);
    await cli('click', 'button');
    await until('the message', async () => (await text()).includes(`from ${name}`));
  });
}

/** A picture of one colour. */
function png(width, height) {
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (kind, data) => { const body = Buffer.concat([Buffer.from(kind), data]); const out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out; };
  const size = Buffer.alloc(13); size.writeUInt32BE(width, 0); size.writeUInt32BE(height, 4); size[8] = 8; size[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', size), chunk('IDAT', deflateSync(Buffer.alloc((width * 3 + 1) * height, 120).map((x, i) => (i % (width * 3 + 1) ? x : 0)))), chunk('IEND', Buffer.alloc(0))]);
}

async function pages() {
  await follow('getting-started');
  assert.match(printed, /\[ 'Hello' \]/);
  await sh(`npx pbvex-server superuser create you@example.com - --dir ${DATA}`, { quiet: true });
  const app = cwd;

  await follow('functions');
  assert.match(await list('hooks'), /it works/);
  assert.match(await client(`console.log(await client.action(api.status.post, { url: '${url}/api/health' }), await client.query(api.messages.list, { channel: 'status' }));`), /200 \[.*answered 200/);
  assert.match(await client(`await client.query(api.rooms.open, { name: 'x' }).catch((e) => console.log(e.code, e.data));`), /not_found.*room: 'x'/s);

  await follow('scheduling');
  await client(`await client.mutation(api.reminders.clearIn, { channel: 'hooks', minutes: 0 });`);
  await until('the scheduled function', async () => (await list('hooks')).includes('[]'));
  await client(`await client.mutation(api.messages.send, { channel: 'later', body: 'x' });
    const job = await client.mutation(api.reminders.clearAt, { channel: 'later', time: Date.now() + 1500 });
    await client.mutation(api.reminders.keep, { job });`);
  await sleep(4000);
  assert.match(await list('later'), /x/, 'a cancelled job ran');
  assert.equal((await admin('GET', 'crons')).crons[0].name, 'empty-the-test-channel');
  console.log('ok   what the pages about functions and scheduling say');

  await follow('schema');
  const now = (await admin('GET', 'deployments')).deployments.find((d) => d.active);
  await admin('POST', `/api/pbvex/deployments/${now.deploymentId}/rollback`);
  assert.match(await list('general'), /\[ 'Hello', 'Hello' \]/);
  await admin('POST', `/api/pbvex/deployments/${now.deploymentId}/activate`, { atomic: true });
  assert.match(await list('general'), /unknown: Hello/);
  console.log('ok   going back and forth between schemas');

  await follow('queries');
  assert.match(await client(`const all = await client.query(api.tasks.dueBefore, { project: 'garden', time: Date.now() + 1000 });
    await client.mutation(api.tasks.finish, { id: all[0]!._id });
    await client.mutation(api.comments.add, { task: all[0]!._id, body: 'blue' });
    const left = await client.query(api.tasks.dueBefore, { project: 'garden', time: Date.now() + 1000 });
    const none = await client.query(api.tasks.dueBefore, { project: 'garden', time: 1 });
    const one = await client.query(api.comments.taskWithComments, { id: all[0]!._id });
    console.log(all.map((t) => t.title).join(), left.map((t) => t.title).join(), none.length, one!.title, one!.done, one!.comments[0]!.body);`), /^Paint,Sand,Varnish Sand,Varnish 0 Paint true blue$/m);

  await follow('files');
  assert.match(await sh(`curl -s -o /dev/null -w '%{http_code}' "${(await client(`console.log(await client.mutation(api.files.uploadLink));`)).trim()}" --data ''`, { quiet: true }), /4\d\d/);
  // What a function deletes is gone soon after, long before the server looks for leftovers.
  writeFileSync(join(cwd, 'pbvex/discard.ts'), `import type { StorageId } from 'pbvex/server';
import { v } from 'pbvex/values';
import { mutation } from './_generated/server';
export const discard = mutation({ args: { id: v.string() }, handler: async (ctx, args) => { await ctx.storage.delete(args.id as StorageId); } });
`);
  changed = true;
  const onDisk = () => readdirSync(join(cwd, '.pbvex/dev/local/pb_data/files'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length;
  const files = onDisk();
  assert.ok(files > 0);
  await discard();
  await until('a file fewer on the disk', () => onDisk() < files, 5000);
  await bucket();
  rmSync(join(cwd, 'pbvex/discard.ts'));
  changed = true;
  await start(DEV);

  writeFileSync(join(cwd, 'picture.png'), png(640, 320));
  await follow('images');
  assert.match(printed, /640 x 320/);
  await assert.rejects(client(`const r = await fetch(await client.mutation(api.photos.uploadLink), { method: 'POST', headers: { 'content-type': 'image/png' }, body: 'no picture' }); if (!r.ok) throw new Error('refused ' + r.status);`), /refused 415/);

  await follow('sign-in', {
    admin: async (code) => {
      const { token } = await ask('POST', '/api/collections/_superusers/auth-with-password', { identity: 'you@example.com', password: PASSWORD });
      await sh(`TOKEN=${token}\n${code}`);
      const { settings } = (await admin('GET', 'groups')).groups.find((g) => g.name === 'users');
      assert.deepEqual([settings.signUp, settings.password.enabled, settings.otp.enabled], ['closed', true, true]);
      await assert.rejects(ask('POST', '/api/collections/users/records', { email: 'late@example.com', password: PASSWORD, passwordConfirm: PASSWORD }), /403/);
      await admin('PATCH', 'groups/users', { settings: { signUp: 'open' } });
    },
    // They need the mail server, so `mail` runs them.
    code: () => {}, mfa: () => {},
  });
  assert.match(await client(`await client.query(api.me.whoAmI).catch((e) => console.log(e.code));`), /unauthorized/);

  await follow('permissions');
  assert.match(await client(`const other = new Client('${url}');
    const users = other.auth.collection('users');
    const password = '${PASSWORD}';
    await users.create({ email: 'eve@example.com', password, passwordConfirm: password });
    await users.authWithPassword('eve@example.com', password);
    await client.auth.collection('users').authWithPassword('ada@example.com', password);
    const refused = (e: any) => e.code;
    const id = await client.mutation(api.notes.add, { body: 'mine' });
    console.log((await client.query(api.notes.mine)).length, (await other.query(api.notes.mine)).length, await other.mutation(api.notes.remove, { id }).catch(refused), await new Client('${url}').query(api.notes.mine).catch(refused));
    await client.mutation(api.notes.remove, { id });
    await client.mutation(api.teams.create, { team: 'a' });
    await client.mutation(api.teams.invite, { team: 'a', account: 'someone' });
    console.log((await client.query(api.notes.mine)).length, await other.mutation(api.teams.create, { team: 'a' }).catch(refused), await other.mutation(api.teams.invite, { team: 'a', account: 'eve' }).catch(refused));`), /1 0 not_found unauthorized\n0 conflict forbidden/);
  console.log('ok   who may do what');

  await follow('emails');
  await mail();

  const hooks = [];
  const service = createWebServer((q, r) => { let body = ''; q.on('data', (b) => { body += b; }); q.on('end', () => { hooks.push(`${q.headers.authorization} ${body}`); r.end('ok'); }); });
  await new Promise((done) => service.listen(0, '127.0.0.1', done));
  await follow('components');
  const mounts = join(cwd, 'pbvex/app.ts');
  const written = readFileSync(mounts, 'utf8');
  writeFileSync(mounts, written.replace('https://hooks.example.com/chat', `http://127.0.0.1:${service.address().port}/`));
  changed = true;
  await runInternal('announce', 'announce', { text: 'ready' });
  assert.deepEqual(hooks, ['Bearer only-for-tests ready']);
  assert.match(await client(`console.log(await client.query(api.components.team.functions.count));`), /^1$/m);
  await start(DEV);
  assert.match(JSON.stringify(await runInternal('announce', 'announce', { text: 'no key' }).catch((e) => e.message)), /error|fail/i);
  await until('the reason in the log', () => server.log.includes('NOTIFY_KEY'));
  writeFileSync(mounts, written);
  changed = true;
  service.close();
  console.log('ok   a component with a secret, and what happens without it');

  const others = readFileSync(join(cwd, 'pbvex/app.ts'), 'utf8');
  // The page says to keep the other components, and those of the page before are still in use.
  await follow('webhooks', { 'pbvex/app.ts': (code) => {
    writeFileSync(join(cwd, 'pbvex/app.ts'), code.replace("import { hooks }", "import { notify } from './components/notify/component';\nimport { hooks }").replace('[mount(hooks', `[${/mount\(notify.*\}\)/.exec(others)[0]}, mount(hooks`));
    changed = true;
  } });
  const events = async () => (await admin('POST', 'documents/query', { component: '', table: 'events', order: 'asc', limit: 50, cursor: null })).documents.map((d) => `${d.service} ${d.event} ${d.text}`).sort();
  assert.deepEqual(await events(), ['github 1 star created by ada']);
  {
    // GitHub sends an event again, and first of all a ping, which has no action.
    const hook = async (event, delivery, body) => { const r = await fetch(`${url}/api/pbvex/webhooks/github`, { method: 'POST', body, headers: { 'x-github-event': event, 'x-github-delivery': delivery, 'x-hub-signature-256': `sha256=${createHmac('sha256', 'only-for-tests').update(body).digest('hex')}` } }); return `${r.status} ${await r.text()}`; };
    const star = '{"action":"deleted","sender":{"login":"eve"}}';
    assert.deepEqual([await hook('ping', '2', '{"zen":"Keep it logically awesome."}'), await hook('star', '3', star), await hook('star', '3', star)], ['200 ok', '200 ok', '200 ok']);
    assert.deepEqual(await events(), ['github 1 star created by ada', 'github 3 star deleted by eve']);
    assert.match(await client(`const { internal } = await import('#pbvex/_generated/api'); await client.mutation(internal.events.save as any, { service: 'github', event: '4', text: 'forged' }).catch((e: any) => console.log('refused', e.message));`), /refused/);
    // As Stripe signs: the time and the body, with an old secret besides the new one while that is being changed.
    const body = '{"id":"evt_1","type":"invoice.paid","name":"é"}', now = Math.floor(Date.now() / 1000);
    const sign = (time, secret = 'whsec_only-for-tests') => createHmac('sha256', secret).update(`${time}.${body}`).digest('hex');
    const post = async (header, sent = body) => (await fetch(`${url}/api/pbvex/webhooks/stripe`, { method: 'POST', headers: header ? { 'stripe-signature': header } : {}, body: sent })).status;
    assert.deepEqual([
      await post(`t=${now},v1=${sign(now)}`), await post(`t=${now},v1=${sign(now, 'old')},v1=${sign(now)},v0=00`),
      await post(`t=${now},v1=${sign(now)}`, `${body} `), await post(`t=${now},v1=${sign(now, 'old')}`), await post(`t=${now - 301},v1=${sign(now - 301)}`),
      await post(`t=${now - 1},v1=${sign(now)}`), await post(`t=x,v1=${sign('x')}`), await post(`v1=${sign('')}`), await post(''),
    ], [200, 200, 401, 401, 401, 401, 401, 401, 401]);
    assert.deepEqual(await events(), ['github 1 star created by ada', 'github 3 star deleted by eve', 'stripe evt_1 invoice.paid']);
    const large = async (n) => { const text = JSON.stringify({ action: 'x'.repeat(n), sender: { login: 'eve' } }); return (await fetch(`${url}/api/pbvex/webhooks/github`, { method: 'POST', headers: { 'x-hub-signature-256': 'sha256=00' }, body: text })).status; };
    assert.deepEqual([await large(750_000), await large(1_000_000)], [401, 500]);
  }
  writeFileSync(join(cwd, 'pbvex/app.ts'), others);
  for (const gone of ['pbvex/webhooks.ts', 'pbvex/events.ts', 'pbvex/components/hooks']) rmSync(join(cwd, gone), { recursive: true });
  changed = true;
  await start(DEV);
  console.log('ok   signed webhooks, and forged, old and changed ones');

  await follow('client');
  {
    // The same live query as an EventSource asks for it. A new version of the app doesn't end it.
    const args = '{"channel":"general"}';
    const name = (await sh('node names.ts', { quiet: true })).trim();
    const id = createHash('sha256').update(`v1:${name}:${args}`).digest('hex');
    const gone = new AbortController();
    const stream = await fetch(`${url}/api/pbvex/realtime?${new URLSearchParams({ id, path: name, args })}`, { headers: { accept: 'text/event-stream' }, signal: gone.signal });
    assert.equal(stream.status, 200);
    let [events, ended] = ['', false];
    (async () => { for await (const part of stream.body) events += new TextDecoder().decode(part); })().catch(() => {}).finally(() => { ended = true; });
    await until('the first result', () => events.includes('"op":"message"'));
    writeFileSync(join(cwd, 'pbvex/another.ts'), `import { query } from './_generated/server';\nexport const one = query({ args: {}, handler: async () => 1 });\n`);
    changed = true;
    await active();
    await until('the result of the new version', () => events.split('"op":"subscribe"').length === 3);
    assert.equal(ended, false);
    gone.abort();
    rmSync(join(cwd, 'pbvex/another.ts'));
    changed = true;
    console.log('ok   a live query without the client');
  }

  const vite = async (code) => {
    await active();
    const at = await freePort();
    const child = run(`${code.trim()} --port ${at} --strictPort --host 127.0.0.1`);
    try { await chat('vite', `http://127.0.0.1:${at}/`); } catch (e) { throw new Error(`${e.message}\n${child.log}`); } finally { await end(child); }
  };
  await follow('react', { vite });
  await chat('build', `${url}/`);
  await sh('npx tsc --ignoreConfig --noEmit --jsx react-jsx --module esnext --moduleResolution bundler --target es2022 --lib es2022,dom --types vite/client --strict --skipLibCheck src/main.tsx', { quiet: true });
  console.log('ok   React in a browser, from Vite and from the server');

  await follow('testing');
  assert.equal(await fetch(`http://127.0.0.1:${testPort}/api/health`).then(() => 'still there', () => 'gone'), 'gone');

  await follow('command-line');
  await follow('dashboard');
  assert.equal((await fetch(`${url}/_/`)).status, 200);
  assert.deepEqual((await admin('GET', 'groups')).groups.find((g) => g.admins).accounts, 2);

  await sh('pbvex superuser create you@example.com - --dir ./pb_data', { quiet: true });
  await start(plain());
  // Without the dashboard there is a small page for the links in emails, or the app's own.
  assert.equal((await fetch(`${url}/_/_app/version.json`)).status, 404);
  assert.match(await (await fetch(`${url}/_/`)).text(), /confirm-email-change/);
  mkdirSync(join(cwd, 'pb_public/_'), { recursive: true });
  writeFileSync(join(cwd, 'pb_public/_/index.html'), 'a page of the app');
  assert.equal(await (await fetch(`${url}/_/`)).text(), 'a page of the app');
  rmSync(join(cwd, 'pb_public/_'), { recursive: true });
  await sh(`PBVEX_TOKEN=only-on-my-machine npx pbvex deploy --url ${url} && echo '// more' >> pbvex/status.ts && echo 'export const more = 1;' >> pbvex/lib/who.ts && PBVEX_LOCAL_TOKEN=only-on-my-machine npx pbvex deploy`, { quiet: true });
  await sh('PBVEX_TOKEN=only-on-my-machine npx pbvex rollback', { quiet: true });
  console.log('ok   tokens and going back');

  await follow('configuration');
  await configuration();
  await databases();
  await stop();

  // Another app, with SvelteKit.
  cwd = top;
  await sh('npx --yes sv@latest create kit --template minimal --types ts --no-add-ons --no-install && cd kit && npm install', { quiet: true });
  await follow('svelte');
  for (const b of blocks('getting-started').list.filter((x) => /^pbvex\/(schema|messages)/.test(x.what))) writeFileSync(join(cwd, b.what), b.code);
  await start(DEV);
  await sh('npm run check', { quiet: true });
  await vite('npx vite dev');
  console.log('ok   SvelteKit in a browser');
  await stop();

  cwd = app;
  await upgrading();
  await follow('limits');
}

/** Every option of the page has to exist, with that default, and every option of the server has to be on the page. */
async function configuration() {
  const { text } = blocks('configuration');
  const rows = [...text.matchAll(/^\| (`.*?) \| (.*?) \|/gm)].map(([, names, value]) => ({ names: [...names.matchAll(/`([^`]+)`/g)].map((m) => m[1]), value: value.replaceAll('`', '').trim() }));
  const flags = rows.flatMap((r) => r.names.filter((n) => n.startsWith('--')));
  const help = await sh('pbvex --help', { quiet: true });
  const known = [...new Set(help.match(/--[a-zA-Z][\w-]*/g))];
  assert.deepEqual(known.filter((f) => !flags.includes(f)), [], 'options that the page lacks');
  assert.deepEqual(flags.filter((f) => !known.includes(f)), [], 'options that the server lacks');
  // The defaults, given explicitly, are the same settings.
  await start(plain());
  const before = await admin('GET', 'settings');
  const given = rows.flatMap((r) => { const f = r.names.find((n) => n.startsWith('--')); return f && !['none', 'all', '--appUrl'].includes(r.value) && f !== '--appUrl' ? [`${f}=${here(r.value)}`] : []; });
  await start(`PBVEX_DEV_DEPLOY_TOKEN=only-on-my-machine pbvex serve ${given.join(' ')}`);
  assert.deepEqual(await admin('GET', 'settings'), before);
  assert.ok(given.length > 12, given.join(' '));
  assert.equal(before.appUrl, `http://localhost:${port}`);
  assert.equal(before.mail.senderName, 'Support');
  assert.equal(before.mail.senderAddress, 'support@example.com');
  assert.equal(before.mail.appName, 'Acme');
  // The same through the environment.
  const values = { PBVEX_APP_URL: 'https://a.example', PBVEX_STORAGE_MAX_FILE_SIZE: '1000', PBVEX_STORAGE_MAX_FILES: '7', PBVEX_STORAGE_ALLOWED_TYPES: 'image/*', PBVEX_STORAGE_TOKEN_MAX_SIZE: '900', PBVEX_STORAGE_UPLOAD_TTL: '2h', PBVEX_STORAGE_URL_SIGN_TTL: '1m', PBVEX_STORAGE_PUBLIC_CACHE_TTL: '1m', PBVEX_STORAGE_CLEANUP_INTERVAL: '2h', PBVEX_STORAGE_BASE_URL: 'https://f.example', PBVEX_STORAGE_BASE_PATH: '/api/pbvex/f', PBVEX_TRUSTED_PROXIES: '10.0.0.0/8' };
  assert.deepEqual(rows.flatMap((r) => r.names.filter((n) => n.startsWith('PBVEX_') && r.names.length > 1 && !/SMTP|DATABASE/.test(n))).filter((n) => !values[n]), []);
  await start(plain(), values);
  const s = await admin('GET', 'settings');
  assert.deepEqual([s.appUrl, s.storage.maxFileBytes, s.storage.maxFiles, s.storage.allowedTypes, s.storage.tokenMaxBytes, s.storage.uploadTtlMs, s.storage.urlTtlMs, s.storage.publicCacheMs, s.storage.baseUrl, s.storage.basePath], ['https://a.example', 1000, 7, ['image/*'], 900, 7_200_000, 60_000, 60_000, 'https://f.example', '/api/pbvex/f']);
  await stop();
  for (const wrong of ['--admin-ui maybe', '--storageMaxFileSize 1073741825', '--storageBasePath /files', '--nonsense 1']) await sh(here(`pbvex serve --http 127.0.0.1:8090 --dir ./pb_data ${wrong}`), { fails: true, quiet: true });
  await sh('PBVEX_DEV_DEPLOY_TOKEN=x pbvex serve --http :0 --dir ./pb_data', { fails: true, quiet: true });
  console.log(`ok   ${known.length} options and their defaults`);
}

/** Has a function delete the newest file. Its link has to stop working at once. */
async function discard() {
  const id = (await admin('GET', 'files')).files[0].storageId;
  await client(`await client.mutation(api.discard.discard, { id: '${id}' }); if (await client.query(api.files.link, { id: '${id}' }) !== null) throw new Error('it still has a link');`);
}

/** Uses bucket.env with a real S3 server, whose address and keys come from the environment. */
async function bucket() {
  const { DOCS_S3_ENDPOINT: endpoint, DOCS_S3_KEY: key, DOCS_S3_SECRET: secret } = process.env;
  if (!endpoint) { console.log('SKIP the bucket: set DOCS_S3_ENDPOINT, DOCS_S3_KEY and DOCS_S3_SECRET'); return; }
  const vars = Object.fromEntries(readFileSync(join(cwd, 'bucket.env'), 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s)));
  Object.assign(vars, { PBVEX_HOST_STORAGE_S3_ENDPOINT: endpoint, PBVEX_HOST_STORAGE_S3_ACCESS_KEY: key, PBVEX_HOST_STORAGE_S3_SECRET: secret });
  const { PBVEX_HOST_STORAGE_S3_BUCKET: name, PBVEX_HOST_STORAGE_S3_REGION: region } = vars;
  const stored = () => {
    const xml = execFileSync('curl', ['-sf', '--aws-sigv4', `aws:amz:${region}:s3`, '--user', `${key}:${secret}`, `${endpoint}/${name}?list-type=2`], { encoding: 'utf8' });
    return (xml.match(/<Key>[^<]*\/blob<\/Key>/g) ?? []).length;
  };
  // The server of an earlier run is gone for good, and this is what the page says to do then.
  execFileSync('curl', ['-sf', '-X', 'DELETE', '--aws-sigv4', `aws:amz:${region}:s3`, '--user', `${key}:${secret}`, `${endpoint}/${name}/storage/.pbvex-server`]);
  const old = (await sh('node upload.ts', { quiet: true })) && (await admin('GET', 'files')).files[0].storageId;
  for (const style of ['false', 'true']) {
    vars.PBVEX_HOST_STORAGE_S3_FORCE_PATH_STYLE = style;
    await start(DEV, vars);
    const before = stored();
    assert.match(await sh('node upload.ts', { quiet: true }), /some text/);
    assert.equal(stored(), before + 1);
  }
  // A server that finds its bucket in use waits two and a half times as long as between two looks.
  await start(DEV, { ...vars, PBVEX_STORAGE_CLEANUP_INTERVAL: '1s' });
  const full = stored();
  await discard();
  await until('a file fewer in the bucket', () => stored() === full - 1, 10_000);
  const { path } = await admin('POST', `files/${old}/link`, {});
  assert.notEqual((await fetch(url + path)).status, 200, 'a file from before is still there');
  // A second server with the same bucket deletes nothing from it.
  const second = await freePort();
  const other = spawn('pbvex', ['serve', '--http', `127.0.0.1:${second}`, '--dir', join(top, 'other'), '--storageCleanupInterval', '1s'], { env: { ...env, ...vars }, detached: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let said = '';
  other.stderr.on('data', (b) => { said += b; });
  const kept = stored();
  try { await sleep(4000); assert.equal(stored(), kept, 'the other server deleted files'); assert.match(said, /belongs to a server with another data directory/); } finally { process.kill(-other.pid, 'SIGTERM'); }
  console.log('ok   files in a bucket, with both kinds of addresses, and a second server leaves them alone');
}

/** Uses mail.env with a mail server that keeps what it gets. */
async function mail() {
  let got = '';
  const post = createServer((s) => {
    let data = false;
    s.write('220 test\r\n');
    s.on('data', (b) => {
      got += b;
      for (const line of b.toString().split('\r\n').filter(Boolean)) {
        if (data) { if (line === '.') { data = false; s.write('250 ok\r\n'); } } else if (line === 'DATA') { data = true; s.write('354 go\r\n'); } else if (/^EHLO/.test(line)) s.write('250-test\r\n250 AUTH PLAIN LOGIN\r\n'); else if (/^AUTH/.test(line)) s.write('235 ok\r\n'); else if (line === 'QUIT') s.end('221 bye\r\n'); else s.write('250 ok\r\n');
      }
    });
    s.on('error', () => {});
  });
  await new Promise((done) => post.listen(0, '127.0.0.1', done));
  const vars = Object.fromEntries(readFileSync(join(cwd, 'mail.env'), 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s)));
  await start(DEV, { ...vars, PBVEX_SMTP_HOST: '127.0.0.1', PBVEX_SMTP_PORT: String(post.address().port) });
  await client(`const users = client.auth.collection('users');\n${blocks('sign-in').list.find((b) => b.lang === 'ts' && b.what === 'example').code}`);
  await until('two emails', () => (got.match(/^Subject:/gm) ?? []).length === 2);
  assert.match(got, /chat@example\.com/);
  const bodies = [...got.matchAll(/base64\r\n\r\n([\w+/=\r\n]+)/g)].map((m) => Buffer.from(m[1], 'base64').toString()).join('\n');
  assert.match(bodies, new RegExp(`http://localhost:${port}/_/#/auth/confirm-verification/`));
  assert.match(bodies, /confirm-password-reset/);
  assert.match(got, /Chat/);
  // A wrong password doesn't use up the link, and the right one confirms the address.
  const link = /confirm-verification\/([\w.-]+)/.exec(bodies)[1];
  const verified = async () => (await client(`console.log('verified', (await client.auth.collection('users').authWithPassword('ada@example.com', '${PASSWORD}')).record.verified);`)).includes('verified true');
  const confirm = (password) => client(`const users = client.auth.collection('users'); const token = '${link}', password = '${password}';\n${blocks('sign-in').list.find((b) => b.code.includes('confirmVerification')).code}`);
  await assert.rejects(confirm('a wrong one'), /password/i);
  assert.equal(await verified(), false);
  await confirm(PASSWORD);
  assert.equal(await verified(), true);
  // What follows is about an address that isn't confirmed.
  const ada = (await admin('GET', 'accounts?group=users')).accounts.find((a) => a.email === 'ada@example.com');
  await admin('PATCH', `/api/collections/users/records/${ada.id}`, { verified: false });

  got = '';
  await client(`await client.mutation(api.welcome.join, { name: 'Ada & Co', email: 'ada@example.com' });`);
  await until('the email of the app', () => got.includes('Subject:') && got.includes('\r\n.\r\n'));
  const own = [...got.matchAll(/base64\r\n\r\n([\w+/=\r\n]+)/g)].map((m) => Buffer.from(m[1], 'base64').toString()).join('\n') || got;
  assert.match(own, /Hello Ada & Co,/);
  assert.match(own, /Hello Ada &amp; Co,/);

  // The code comes from the email, as it would from a person.
  const typed = join(top, 'code');
  const last = setInterval(() => { const c = [...got.matchAll(/base64\r\n\r\n([\w+/=\r\n]+)/g)].map((m) => /\b\d{8}\b/.exec(Buffer.from(m[1], 'base64').toString())?.[0]).filter(Boolean).at(-1); if (c) writeFileSync(typed, c); }, 50);
  const signIn = async (what) => {
    got = '';
    rmSync(typed, { force: true });
    const { code } = blocks('sign-in').list.find((b) => b.what === what);
    assert.ok(code.includes('otpId, code'));
    writeFileSync(join(cwd, 'check.ts'), `import { Client } from '@pbvex/client';\nimport { existsSync, readFileSync } from 'node:fs';\nconst users = new Client('${url}').auth.collection('users');\nconst password = 'correct horse battery';\nconst read = async () => { for (;;) { if (existsSync('${typed}')) return readFileSync('${typed}', 'utf8'); await new Promise((r) => setTimeout(r, 50)); } };\n${code.replace('otpId, code', 'otpId, await read()')}\nconsole.log('in as', (await users.authRefresh()).record.email);\n`);
    assert.match(await sh('node check.ts', { quiet: true }), /in as ada@example\.com/);
  };
  await signIn('code');
  // The password from before is gone, as the page says.
  const again = { identity: 'ada@example.com', password: PASSWORD };
  await assert.rejects(ask('POST', '/api/collections/users/auth-with-password', again), /400/);
  const { id } = (await admin('GET', 'accounts?group=users')).accounts.find((a) => a.email === again.identity);
  await admin('PATCH', `/api/collections/users/records/${id}`, { password: PASSWORD, passwordConfirm: PASSWORD, verified: false });
  await admin('PATCH', 'groups/users', { settings: { mfa: { enabled: true } } });
  await signIn('mfa');
  assert.ok(got.includes('Subject:'), 'the password alone was enough');
  clearInterval(last);
  await admin('PATCH', 'groups/users', { settings: { mfa: { enabled: false } } });
  await admin('PATCH', 'groups/_superusers', { settings: { otp: { enabled: true }, mfa: { enabled: true } } });
  await sh(`npx pbvex-server superuser password-only --dir ${DATA}`, { quiet: true });
  assert.equal((await admin('GET', 'groups')).groups.find((g) => g.admins).settings.mfa.enabled, false);
  post.close();
  console.log('ok   the emails about accounts, codes and a second step');
}

/** Starts a server on a directory, and says how many documents its tables have. */
async function tables(dir, vars = '') {
  const at = await freePort();
  await sh(`${vars}pbvex superuser upsert you@example.com - --dir ${dir}`, { quiet: true });
  const child = run(`exec env ${vars}pbvex serve --http 127.0.0.1:${at} --dir ${dir}`);
  try {
    const base = `http://127.0.0.1:${at}`;
    await until('a server', () => fetch(`${base}/api/health`).then((r) => r.ok, () => false));
    const { token } = await (await fetch(`${base}/api/collections/_superusers/auth-with-password`, { method: 'POST', body: JSON.stringify({ identity: 'you@example.com', password: PASSWORD }) })).json();
    return (await (await fetch(`${base}/api/pbvex/admin/tables`, { headers: { authorization: `Bearer ${token}` } })).json()).tables.map((t) => [t.name, t.documents]);
  } finally { await end(child); }
}

/** The databases of the page, each with an app of its own in it. */
async function databases() {
  const { DOCS_POSTGRES_URL: postgres } = process.env;
  const PLACE = 'postgres://chat:PASSWORD@127.0.0.1/chat';
  const empty = () => execFileSync('psql', [postgres, '-qc', 'DROP SCHEMA public CASCADE; CREATE SCHEMA public'], { stdio: ['ignore', 'ignore', 'ignore'] });
  if (!postgres) console.log('SKIP Postgres: set DOCS_POSTGRES_URL');
  await stop();
  const before = await tables('./pb_data');
  assert.ok(before.length > 3);
  let pglite;
  try {
    await follow('databases', {
      postgres: async (code) => {
        if (code.includes(PLACE)) { if (!postgres) return; empty(); }
        await start(`PBVEX_DEV_DEPLOY_TOKEN=only-on-my-machine ${code.trim().replace(PLACE, `'${postgres}'`)} --http 127.0.0.1:${port} --dir ./elsewhere`);
        await sh(`PBVEX_TOKEN=only-on-my-machine npx pbvex deploy --url ${url}`, { quiet: true });
        await client(`await client.mutation(api.messages.send, { channel: 'db', body: 'kept' });`);
        assert.match(await list('db'), /kept/);
        await stop();
        assert.ok(!existsSync(join(cwd, 'elsewhere/pbvex.db')), 'it made a SQLite database');
        rmSync(join(cwd, 'elsewhere'), { recursive: true, force: true });
        console.log(`ok   an app on ${code.includes(PLACE) ? 'Postgres' : 'PGlite'}`);
      },
      pglite: async (code) => {
        pglite = run(code.trim(), { npm_config_yes: 'true' });
        await until('PGlite', () => /listening/i.test(pglite.log), 60_000).catch((e) => { throw new Error(`${e.message}\n${pglite.log}`); });
      },
      move: async (code) => {
        if (!postgres) return;
        empty();
        await sh(code.replace(PLACE, `'${postgres}'`));
        assert.deepEqual(await tables('./pb_data_new', `PBVEX_DATABASE_URL='${postgres}' `), before);
        console.log('ok   moving from SQLite to Postgres');
      },
    });
  } finally { await end(pglite); await stop(); }
}

/** Moves an app of the last version that was built on PocketBase. */
async function upgrading() {
  mkdirSync(join(top, 'old'));
  cwd = join(top, 'old');
  await sh('npm init -y && npm pkg set type=module && npm install --save-dev pbvex@0.7.1 && npm install @pbvex/client@0.7.1 && npx pbvex init && npx pbvex codegen', { quiet: true });
  for (const b of blocks('getting-started').list.filter((x) => /^pbvex\/(schema|messages)/.test(x.what))) writeFileSync(join(cwd, b.what), b.code);
  const token = 'only-on-my-machine-0123456789-0123456789';
  await start(`PBVEX_DEV_DEPLOY_TOKEN=${token} npx pbvex serve --http 127.0.0.1:${port} --dir ./pb_data`);
  await sh(`PBVEX_TOKEN=${token} npx pbvex deploy --url ${url}`, { quiet: true });
  await client(`await client.mutation(api.messages.send, { channel: 'a', body: 'from before' });`);
  await stop();
  await follow('upgrading', {
    upgrade: (code) => sh(code),
    import: async (code) => {
      const [copy, serve] = code.trim().split('\n');
      await sh(copy);
      await start(`${serve} --http 127.0.0.1:${port}`);
      assert.match(await list('a'), /from before/);
      await stop();
    },
  });
}

async function selfHosting() {
  copyFileSync(binary, join(top, 'pbvex'));
  const began = Math.floor(Date.now() / 1000);
  let token = '';
  const go = (code) => sh(code.replace('TOKEN npx', `${token} npx`));
  await follow('self-hosting', {
    system: async (code) => {
      if (code.includes('install -m')) cwd = top;
      if (code.includes('superuser')) await sleep(1500);
      if (code.includes('curl')) await until('the certificate', () => spawnSync('curl', ['-sf', 'https://app.example.com/api/health']).status === 0);
      await go(code);
    },
    remote: async (code) => {
      if (code.startsWith('PBVEX_TOKEN')) {
        mkdirSync(join(top, 'chat'), { recursive: true });
        cwd = join(top, 'chat');
        await sh('npm init -y && npm pkg set type=module && npm install --save-dev pbvex && npm install @pbvex/client && npx pbvex init');
        for (const b of blocks('getting-started').list.filter((x) => /^pbvex\/(schema|messages)/.test(x.what))) writeFileSync(join(cwd, b.what), b.code);
      }
      await go(code);
      if (!token) ({ token } = JSON.parse(printed));
    },
  });
  cwd = join(top, 'chat');
  await until('the new server', () => spawnSync('curl', ['-sf', `${url}/api/health`]).status === 0);
  const psOf = async () => (await sh('ps -u pbvex -o pid=,args=', { quiet: true })).split('\n').filter((l) => /\/usr\/local\/bin\/pbvex|\/proc\/self\/exe|serve-guarded| engine$/.test(l));
  const call = `import { Client } from '@pbvex/client';\nimport { api } from '#pbvex/_generated/api';\nconst c = new Client('https://app.example.com');\n`;
  writeFileSync(join(cwd, 'send.ts'), `${call}console.log(await c.mutation(api.messages.send, { channel: 'a', body: 'kept' }));\n`);
  await sh('node send.ts', { quiet: true });
  const list = await psOf();
  console.log(list.join('\n'));
  assert.ok(list.some((l) => / serve /.test(l)) && list.some((l) => /serve-guarded/.test(l)) && list.some((l) => / engine$/.test(l)));
  // A fault in the server: the guard starts it again.
  const pid = list.find((l) => /serve-guarded/.test(l)).trim().split(' ')[0];
  const at = Date.now();
  await sh(`sudo kill -SEGV ${pid}`, { quiet: true });
  await until('the server to be back', async () => { const l = (await psOf()).find((x) => /serve-guarded/.test(x)); return l && l.trim().split(' ')[0] !== pid && spawnSync('curl', ['-sf', `${url}/api/health`]).status === 0; });
  console.log(`ok   back ${Date.now() - at} ms after a fault`);
  // Whose address counts behind the proxy.
  const guess = async () => { for (let i = 0; i < 3; i++) await sh(`curl -s https://app.example.com/api/collections/users/auth-with-password --json '{"identity":"x@example.com","password":"no"}'`, { quiet: true }); };
  const warned = async () => (await sh(`sudo journalctl -u pbvex --no-pager --since @${began}`, { quiet: true })).includes('that isn\'t trusted');
  await guess();
  assert.equal(await warned(), false);
  await sh(`sudo sed -i 's/ --trustedProxies 127.0.0.1//' /etc/systemd/system/pbvex.service && sudo systemctl daemon-reload && sudo systemctl restart pbvex`, { quiet: true });
  await until('the server', () => spawnSync('curl', ['-sf', `${url}/api/health`]).status === 0);
  await guess();
  assert.equal(await warned(), true);
  console.log('ok   the warning about a proxy that is not trusted');

  // Something changes after the backup and is gone when the backup is back.
  const count = async () => { await until('the server', () => spawnSync('curl', ['-sf', `${url}/api/health`]).status === 0); return (await admin('GET', 'tables')).tables[0].documents; };
  let step = 0;
  await follow('backups', { system: async (code) => {
    if (step++ === 1) { assert.equal(await count(), 1); await sh('node send.ts', { quiet: true }); assert.equal(await count(), 2); }
    await go(code);
  } });
  assert.equal(await count(), 1);
  assert.match(await sh('sudo stat -c "%U %a" /var/lib/pbvex', { quiet: true }), /^pbvex 700/);
  console.log('ok   a backup and going back to it');
}

try {
  if (system) await selfHosting(); else await pages();
  console.log(JSON.stringify(counts));
} catch (e) {
  process.exitCode = 1;
  console.log(`FAIL ${e.stack ?? e}\n--- server ---\n${server?.log?.slice(-1500) ?? ''}`);
} finally {
  await stop();
  await Promise.all([...children].map(end));
  registry.close();
  rmSync(top, { recursive: true, force: true });
  // What a failure has left open doesn't matter any more.
  process.exit();
}
