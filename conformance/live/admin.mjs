// Checks the admin API, the dashboard's address, the limits on passwords and the messages of refused deployments.
// usage: node admin.mjs SERVER_BINARY
// PBVEX_TEST_DATABASES can list empty databases, with spaces between them: each server takes the next one.
// PBVEX_TEST_COPY is a program that copies the database at its first argument to the one at its second.
// It starts servers of its own on free ports, each with a new directory, and stops them again.
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const binary = process.argv[2];
if (!binary) { console.error('usage: node admin.mjs SERVER_BINARY'); process.exit(2); }
const artifact = JSON.parse(readFileSync(new URL('../app/artifact.json', import.meta.url), 'utf8'));
const nameOf = (end) => artifact.manifest.functions.find((f) => `${f.modulePath.replace(/^pbvex\/|\.ts$/g, '')}.${f.exportName}` === end).name;
const failures = []; let checks = 0;
const same = (what, got, want) => { checks++; const [a, b] = [JSON.stringify(got), JSON.stringify(want)]; if (a !== b) { failures.push(what); console.log(`FAIL ${what}\n  got  ${a?.slice(0, 600)}\n  want ${b?.slice(0, 600)}`); } };
const ok = (what, yes, seen) => { checks++; if (!yes) { failures.push(what); console.log(`FAIL ${what}${seen === undefined ? '' : `\n  got ${JSON.stringify(seen)?.slice(0, 600)}`}`); } };
const freePort = () => new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });

const databases = process.env.PBVEX_TEST_DATABASES?.split(' ').filter(Boolean);

const running = new Set();
async function serve(flags = [], env = {}, copyOf = {}, database = '') {
  const dir = mkdtempSync(join(tmpdir(), 'pbvex-admin-'));
  if (copyOf.data) cpSync(copyOf.data, join(dir, 'data'), { recursive: true });
  const data = join(dir, 'data');
  const shared = database !== '';
  if (databases) { const url = database || databases.shift(); if (!url) throw new Error('PBVEX_TEST_DATABASES lists too few databases'); if (copyOf.database) execFileSync(process.env.PBVEX_TEST_COPY, [copyOf.database, url]); database = url; env = { ...env, PBVEX_DATABASE_URL: url }; }
  // On a database that others use already, this would sign them out.
  if (!shared) execFileSync(binary, ['superuser', 'upsert', 'root@example.com', 'password1234', '--dir', data], { env: { ...process.env, ...env } });
  const port = await freePort();
  const child = spawn(binary, ['serve', '--admin-ui', '--http', `127.0.0.1:${port}`, '--dir', data, '--publicDir', join(dir, 'none'), ...flags], { env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'pipe'] });
  const s = { url: `http://127.0.0.1:${port}`, log: '', dir, data, database };
  child.stderr.on('data', (b) => { s.log += b; });
  let over = false; child.on('exit', () => { over = true; });
  s.alive = () => !over;
  s.end = async () => { if (!over) { child.kill('SIGTERM'); for (let i = 0; i < 100 && !over; i++) await sleep(50); if (!over) child.kill('SIGKILL'); } running.delete(s); };
  s.stop = async () => { await s.end(); rmSync(dir, { recursive: true, force: true }); };
  running.add(s);
  for (let i = 0; i < 200; i++) { if (over) throw new Error(`the server ended: ${s.log}`); try { if ((await fetch(`${s.url}/api/health`)).ok) break; } catch { /* not yet */ } await sleep(50); }
  s.ask = async (method, path, body, token, headers = {}) => {
    const r = await fetch(path.startsWith('http') ? path : s.url + path, { method, redirect: 'manual', headers: { ...(body === undefined || body instanceof Uint8Array ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : body instanceof Uint8Array || typeof body === 'string' ? body : JSON.stringify(body) });
    const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* no JSON */ }
    return { status: r.status, json, text, headers: r.headers };
  };
  s.signIn = (group, identity, password, headers) => s.ask('POST', `/api/collections/${group}/auth-with-password`, { identity, password }, undefined, headers);
  s.root = (await s.signIn('_superusers', 'root@example.com', 'password1234')).json.token;
  s.admin = (method, path, body) => s.ask(method, `/api/pbvex/admin/${path}`, body, s.root);
  s.upload = (change = () => {}) => { const a = structuredClone(artifact); change(a.manifest); return s.ask('POST', '/api/pbvex/deployments', a, s.root); };
  s.activate = (id) => s.ask('POST', `/api/pbvex/deployments/${id}/activate`, { atomic: true }, s.root);
  s.deploy = async (change) => { const up = await s.upload(change); if (up.status >= 300) return up; return s.activate(up.json.deploymentId); };
  return s;
}

const user = async (s, email) => { const r = await s.ask('POST', '/api/collections/users/records', { email, password: 'password1234', passwordConfirm: 'password1234' }, s.root); return { id: r.json.id, token: (await s.signIn('users', email, 'password1234')).json.token }; };
const withCron = (m) => { m.deploymentId = 'dep_cron'; m.cronJobs = [{ name: 'later', schedule: '0 0 30 2 *', functionName: nameOf('things.later'), args: { ms: 1, text: 'from cron' } }, { name: 'tidy', schedule: '0 3 * * *', functionName: nameOf('things.doomed'), args: {} }]; };

const PATHS = [['GET', 'overview'], ['GET', 'deployments'], ['GET', 'deployments/x'], ['GET', 'tables'], ['POST', 'documents'], ['POST', 'documents/query'], ['POST', 'documents/delete'], ['GET', 'documents/x'], ['PATCH', 'documents/x'], ['GET', 'functions'], ['POST', 'functions/run'], ['GET', 'logs'], ['GET', 'runs'], ['GET', 'crons'], ['POST', 'crons/off'], ['POST', 'crons/x/run'], ['GET', 'files'], ['POST', 'files/upload'], ['POST', 'files/x/link'], ['DELETE', 'files/x'], ['GET', 'groups'], ['PATCH', 'groups/users'], ['GET', 'accounts?group=users'], ['POST', 'accounts/users/x/sign-out'], ['GET', 'settings'], ['GET', 'nothing'], ['GET', '']];

async function access() {
  const s = await serve(['--dev'], { PBVEX_DEV_DEPLOY_TOKEN: 'dev-deploy-token-for-tests-0123456789' });
  same('deploy', (await s.deploy()).status, 200);
  const u = await user(s, 'ann@example.com');
  for (const [method, path] of PATHS) {
    const body = method === 'GET' || method === 'DELETE' ? undefined : {};
    for (const [who, token] of [['nobody', undefined], ['a user', u.token], ['the deploy token', 'dev-deploy-token-for-tests-0123456789'], ['junk', 'junk']]) {
      const r = await s.ask(method, `/api/pbvex/admin/${path}`, body, token);
      same(`${method} ${path} as ${who}`, [r.status, r.json?.code, r.headers.get('cache-control')], [401, 'unauthorized', 'no-store']);
    }
    const r = await s.ask(method, `/api/pbvex/admin/${path}`, body, s.root);
    ok(`${method} ${path} as administrator`, r.status !== 401 && r.status < 500 && r.headers.get('cache-control') === 'no-store', [r.status, r.text]);
  }
  await s.stop();
}

async function documents() {
  const s = await serve();
  same('tables of nothing', (await s.admin('GET', 'tables')).json, { tables: [] });
  same('functions of nothing', (await s.admin('GET', 'functions')).json, { deploymentId: null, functions: [] });
  same('crons of nothing', (await s.admin('GET', 'crons')).json, { on: true, crons: [] });
  const none = await s.admin('POST', 'documents/query', { table: 'items' });
  same('query of nothing', [none.status, none.json.code, none.json.message], [404, 'not_found', 'No active deployment.']);
  await s.deploy();
  const add = async (document, table = 'items', component) => s.admin('POST', 'documents', { component, table, document });
  const first = await add({ n: 1, group: 'a' });
  same('create fills in defaults', [first.status, first.json.document.flag, typeof first.json.document._id], [201, false, 'string']);
  for (let i = 2; i <= 9; i++) await add({ n: i, group: i % 2 ? 'a' : 'b' });
  const tables = (await s.admin('GET', 'tables')).json.tables;
  same('tables', tables.map((t) => [t.component, t.name, t.documents]), [['', 'items', 9], ['', 'links', 0], ['', 'log', 0], ['', 'photos', 0], ['left', 'entries', 0], ['right', 'entries', 0]]);
  ok('fields and indexes', tables[0].fields.n.type === 'number' && tables[0].indexes.some((i) => i.name === 'by_big'), tables[0]);
  const query = (body) => s.admin('POST', 'documents/query', { table: 'items', ...body });
  const ns = (r) => r.json.documents?.map((d) => d.n);
  same('newest first', ns(await query({ limit: 3 })), [9, 8, 7]);
  same('oldest first', ns(await query({ limit: 3, order: 'asc', index: null, filter: null, cursor: null })), [1, 2, 3]);
  same('index and range', ns(await query({ index: { name: 'by_group_n', range: [{ field: 'group', op: 'eq', value: 'a' }] }, order: 'asc' })), [1, 3, 5, 7, 9]);
  same('filter', ns(await query({ filter: { op: 'eq', args: [{ op: 'field', field: 'n' }, { op: 'literal', value: 4 }] } })), [4]);
  const seen = []; let cursor = null; let pages = 0;
  do { const r = await query({ limit: 4, cursor }); seen.push(...ns(r)); cursor = r.json.nextCursor; pages++; } while (cursor && pages < 9);
  same('pages', [seen, pages], [[9, 8, 7, 6, 5, 4, 3, 2, 1], 3]);
  const one = (await query({ limit: 4 })).json.nextCursor;
  const refuse = async (what, body, status, message) => { const r = await query(body); same(what, [r.status, r.json.message], [status, message]); };
  await refuse('cursor of another query', { limit: 4, order: 'asc', cursor: one }, 400, 'Invalid cursor.');
  await refuse('junk cursor', { cursor: 'junk' }, 400, 'Invalid cursor.');
  await refuse('limit 0', { limit: 0 }, 400, 'Invalid limit.'); await refuse('limit 201', { limit: 201 }, 400, 'Invalid limit.');
  await refuse('unknown table', { table: 'nope' }, 404, 'Table not found.'); await refuse('unknown component', { component: 'nope' }, 404, 'Component not found.');
  await refuse('unknown member', { tabel: 1 }, 400, 'Unknown member "tabel".');
  await refuse('unknown index', { index: { name: 'nope' } }, 400, 'invalid index');
  const id = first.json.document._id;
  same('read', (await s.admin('GET', `documents/${id}`)).json, { table: 'items', document: first.json.document });
  const changed = await s.admin('PATCH', `documents/${id}`, { set: { n: 1.5, tags: ['x'] } });
  same('change', [changed.status, changed.json.document.n, changed.json.document.tags, changed.json.document.group], [200, 1.5, ['x'], 'a']);
  same('unset', (await s.admin('PATCH', `documents/${id}`, { unset: ['tags'] })).json.document.tags, undefined);
  const wrong = async (what, body, message) => { const r = await s.admin('PATCH', `documents/${id}`, body); same(what, [r.status, r.json.code, r.json.message], [400, 'bad_request', message]); };
  await wrong('wrong type', { set: { flag: 'secret' } }, 'field "flag": expected a boolean, found a string');
  await wrong('wrong nested type', { set: { meta: { category: 5 } } }, 'field "meta.category": expected a string, found a number');
  await wrong('required field', { unset: ['group'] }, 'field "group": missing, expected a string');
  await wrong('own id', { set: { _id: 'x' } }, 'field "_id": the server sets it');
  await wrong('unknown field', { set: { nope: 1 } }, 'field "nope": the schema doesn\'t have it');
  same('nothing was written', (await s.admin('GET', `documents/${id}`)).json.document.n, 1.5);
  same('refused create', (await add({ group: 'a' })).json.message, 'field "n": missing, expected a number');
  // Each component has its own documents, and ids of one mean nothing to another.
  const left = await add({ value: 'in left' }, 'entries', 'left');
  same('component', [left.status, (await s.admin('GET', 'documents/' + left.json.document._id + '?component=left')).status, (await s.admin('GET', 'documents/' + left.json.document._id)).status, (await s.admin('GET', 'documents/' + left.json.document._id + '?component=right')).status], [201, 200, 404, 404]);
  same('left has it', (await s.admin('POST', 'functions/run', { name: nameOf('components/left/store.all'), args: {} })).json.ok, true);
  const all = (await query({})).json.documents.map((d) => d._id);
  same('delete with a bad id', [(await s.admin('POST', 'documents/delete', { ids: [all[0], 'junk'] })).status, (await query({})).json.documents.length], [400, 9]);
  same('delete', (await s.admin('POST', 'documents/delete', { ids: [all[0], all[1]] })).json, { deleted: 2 });
  same('delete again', (await s.admin('POST', 'documents/delete', { ids: [all[0], all[2]] })).json, { deleted: 1 });
  same('delete nothing', (await s.admin('POST', 'documents/delete', { ids: [] })).status, 400);
  same('gone', (await s.admin('GET', `documents/${all[0]}`)).status, 404);
  // Large documents make shorter pages instead of an error.
  for (let i = 0; i < 12; i++) await add({ n: 100 + i, group: 'large', tags: ['x'.repeat(900000)] });
  const big = await query({ limit: 200 });
  ok('large documents', big.status === 200 && big.json.documents.length >= 1 && big.json.documents.length < 12 && big.json.nextCursor && big.text.length < 9e6, [big.status, big.json.documents?.length, big.text.length]);
  ok('changes are logged without values', s.log.includes('PBVex admin change') && s.log.includes('"document.delete"') && !s.log.includes('in left') && !s.log.includes('secret'), s.log.slice(-600));
  await s.stop();
}

async function functions() {
  const s = await serve();
  { const r = await s.deploy(withCron); same('deploy with schedules', [r.status, r.json?.message], [200, undefined]); }
  const u = await user(s, 'ann@example.com');
  const list = (await s.admin('GET', 'functions')).json;
  same('functions', [list.deploymentId, list.functions.length], ['dep_cron', artifact.manifest.functions.length]);
  const hook = list.functions.find((f) => f.name === nameOf('things.hook'));
  same('an HTTP action', [hook.component, hook.module, hook.export, hook.type, hook.visibility, hook.route.method, hook.route.path], ['', 'pbvex/things.ts', 'hook', 'httpAction', 'public', 'POST', 'hook/in']);
  same('a component\'s', list.functions.find((f) => f.name === nameOf('components/left/store.all')).component, 'left');
  const run = (name, args, as) => s.admin('POST', 'functions/run', { name: nameOf(name), args, as });
  const echo = (await run('things.echo', { value: [1, null] })).json;
  ok('a query', echo.ok && JSON.stringify(echo.value).includes('[1,null]') && typeof echo.durationMs === 'number' && Array.isArray(echo.logs), echo);
  same('an internal one', (await run('data.note', { text: 'hello' })).json.ok, true);
  const who = async (as) => JSON.stringify((await run('things.who', {}, as)).json.value);
  ok('nobody is signed in', !(await who()).includes(u.id)); ok('as an account', (await who({ group: 'users', id: u.id })).includes(u.id), await who({ group: 'users', id: u.id }));
  const bad = (await run('things.strict', { a: 'secret' })).json;
  ok('a failure is an answer', bad.ok === false && typeof bad.failure === 'string' && typeof bad.error === 'string' && bad.data === null, bad);
  same('unknown function', (await s.admin('POST', 'functions/run', { name: 'nope' })).status, 404); same('unknown account', (await run('things.who', {}, { group: 'users', id: 'nope' })).status, 404);
  same('HTTP action', (await run('things.hook', {})).status, 400);
  // Logs and runs.
  const logs = (await s.admin('GET', `logs?requestId=${bad.requestId}`)).json;
  ok('logs of the call', logs.entries.length >= 1 && logs.entries.every((e) => e.fields.requestId === bad.requestId) && /^[0-9a-f]{16}$/.test(logs.stream), logs);
  const all = (await s.admin('GET', 'logs?limit=200')).json;
  ok('newest first', all.entries.every((e, i) => !i || e.seq < all.entries[i - 1].seq) && all.entries[0].seq === all.newest, all.newest);
  same('nothing after the newest', (await s.admin('GET', `logs?after=${all.newest + 1000}`)).json.entries, []);
  same('bad level', (await s.admin('GET', 'logs?level=loud')).status, 400);
  ok('only errors', (await s.admin('GET', 'logs?level=error')).json.entries.every((e) => e.level === 'error'));
  const runs = (await s.admin('GET', `runs?function=${nameOf('things.echo')}`)).json.runs;
  same('runs', [runs.length, runs[0].type, runs[0].origin, runs[0].outcome, runs[0].requestId], [1, 'query', 'admin', 'ok', echo.requestId]);
  ok('failed runs', (await s.admin('GET', 'runs?outcome=failed')).json.runs.every((r) => r.outcome !== 'ok'));
  // Jobs and schedules.
  const crons = (await s.admin('GET', 'crons')).json.crons;
  same('schedules', crons.map((c) => [c.name, c.schedule, c.function, c.args, c.nextRun === null ? null : c.nextRun.slice(10)]), [['later', '0 0 30 2 *', nameOf('things.later'), { ms: 1, text: 'from cron' }, null], ['tidy', '0 3 * * *', nameOf('things.doomed'), {}, 'T03:00:00.000Z']]);
  same('schedules off', [(await s.admin('POST', 'crons/off')).json, (await s.admin('GET', 'crons')).json.on, (await s.admin('GET', 'crons')).json.crons.map((c) => c.nextRun)], [{ on: false }, false, [null, null]]);
  same('schedules on', [(await s.admin('POST', 'crons/on')).json, (await s.admin('GET', 'crons')).json.on], [{ on: true }, true]);
  const started = await s.admin('POST', 'crons/later/run');
  const job = (await s.ask('GET', `/api/pbvex/jobs/${started.json.jobId}`, undefined, s.root)).json;
  same('a job says what it runs', [started.status, job.function, job.component, job.args], [200, nameOf('things.later'), '', { ms: 1, text: 'from cron' }]);
  same('unknown schedule', (await s.admin('POST', 'crons/nope/run')).status, 404);
  const some = (await s.ask('GET', `/api/pbvex/jobs?function=${nameOf('things.later')}`, undefined, s.root)).json;
  ok('jobs of a function', some.items.length >= 1 && some.items.every((j) => j.function === nameOf('things.later') && !('owner' in j)), some);
  await s.stop();
}

async function rest() {
  const s = await serve();
  { const r = await s.deploy(withCron); same('deploy with schedules', [r.status, r.json?.message], [200, undefined]); }
  const u = await user(s, 'ann@example.com'); await user(s, 'bob_b@example.com');
  // Files.
  const link = await s.admin('POST', 'files/upload');
  const up = await s.ask('POST', link.json.path, new TextEncoder().encode('hello'), undefined, { 'content-type': 'text/plain' });
  const file = (await s.admin('GET', 'files')).json;
  same('files', [link.status, up.status < 300, file.files.length, file.total, file.totalBytes, file.files[0]?.contentType, file.nextCursor], [200, true, 1, 1, 5, 'text/plain', null]);
  const id = file.files[0]?.storageId;
  same('files by type', [(await s.admin('GET', 'files?type=image/')).json.files.length, (await s.admin('GET', 'files?type=text/')).json.files.length, (await s.admin('GET', `files?search=${id}`)).json.files.length, (await s.admin('GET', 'files?search=%25')).json.files.length], [0, 1, 1, 0]);
  const open = (await s.admin('POST', `files/${id}/link`)).json;
  ok('link', open.path.startsWith('/') && new Date(open.expiresAt) > new Date(), open); same('its content', (await s.ask('GET', open.path)).text, 'hello');
  same('delete a file', [(await s.admin('DELETE', `files/${id}`)).status, (await s.admin('DELETE', `files/${id}`)).status, (await s.admin('GET', 'files')).json.total, (await s.ask('GET', open.path)).status], [204, 404, 0, 404]);
  // Accounts.
  const groups = (await s.admin('GET', 'groups')).json.groups;
  same('groups', groups.map((g) => [g.name, g.admins, g.accounts, g.signIn.password]), [['_superusers', true, 1, true], ['users', false, 2, true]]);
  const accounts = async (q) => (await s.admin('GET', `accounts?group=users${q}`)).json;
  same('accounts', (({ accounts: a, total, nextCursor }) => [a.map((x) => x.email), total, nextCursor])(await accounts('')), [['bob_b@example.com', 'ann@example.com'], 2, null]);
  same('search', [(await accounts('&search=ANN')).accounts.length, (await accounts('&search=_')).accounts.length, (await accounts(`&search=${u.id}`)).accounts.length, (await accounts('&search=nope')).accounts.length], [1, 1, 1, 0]);
  const p1 = await accounts('&limit=1'); same('account pages', (await accounts(`&limit=1&cursor=${p1.nextCursor}`)).accounts[0].email, 'ann@example.com');
  same('unknown group', (await s.admin('GET', 'accounts?group=nope')).status, 404);
  const mine = () => s.ask('GET', `/api/collections/users/records/${u.id}`, undefined, u.token);
  const before = (await mine()).status;
  same('sign out', [before, (await s.admin('POST', `accounts/users/${u.id}/sign-out`)).status, (await mine()).status === 200, (await s.admin('POST', 'accounts/users/nope/sign-out')).status], [200, 204, false, 404]);
  // Mail templates.
  const patch = (templates, group = 'users') => s.admin('PATCH', `groups/${group}`, { templates });
  const good = await patch({ passwordReset: { subject: 'New password', body: '<a href="{APP_URL}/r/{TOKEN}">go</a>' } });
  same('a template', [good.status, good.json.templates.passwordReset, good.json.templates.verification.custom], [200, { subject: 'New password', body: '<a href="{APP_URL}/r/{TOKEN}">go</a>', custom: true }, false]);
  same('it stays', (await s.admin('GET', 'groups')).json.groups[1].templates.passwordReset.subject, 'New password');
  for (const [what, t] of [['line break', { subject: 'a\r\nBcc: x@example.com' }], ['separator', { subject: 'a\u2028b' }], ['no link', { body: 'hello' }], ['empty', { subject: ' ' }], ['long subject', { subject: 'x'.repeat(256) }], ['number', { body: 5 }], ['unknown', { from: 'x' }], ['long body', { body: '{TOKEN}' + 'x'.repeat(131072) }]]) same(`refused template: ${what}`, (await patch({ verification: t })).status, 400);
  same('unknown kind', (await patch({ otp: { subject: 'x' } })).status, 400); same('templates of nobody', (await patch({}, 'nope')).status, 404);
  same('back to the default', (await patch({ passwordReset: null })).json.templates.passwordReset.custom, false);
  // Overview, deployments and settings.
  const o = (await s.admin('GET', 'overview')).json;
  same('overview', [o.activeDeployment.deploymentId, o.counts.tables, o.counts.accounts, o.counts.admins, o.counts.files, o.databaseBytes > 0], ['dep_cron', 6, 2, 1, 0, true]);
  const second = await s.deploy();
  const d = (await s.admin('GET', 'deployments')).json.deployments;
  same('deployments', [second.status, d.map((x) => [x.deploymentId, x.active, x.previous, x.counts.crons])], [200, [[artifact.manifest.deploymentId, true, false, 0], ['dep_cron', false, true, 2]]]);
  const detail = (await s.admin('GET', 'deployments/dep_cron')).json; ok('a deployment has its manifest but no code', detail.manifest.cronJobs.length === 2 && !JSON.stringify(detail).includes(artifact.bundle.slice(0, 60)));
  const set = (await s.admin('GET', 'settings')).json;
  same('settings', [set.storage.backend, set.mail.configured, set.devDeployToken, set.functions.timeoutMs > 0, Array.isArray(set.variables)], ['disk', false, false, true, true]);
  // Nothing secret is in any answer.
  const texts = []; for (const p of ['overview', 'deployments', 'groups', 'accounts?group=users', 'accounts?group=_superusers', 'settings', 'files', 'logs?limit=200']) texts.push((await s.admin('GET', p)).text);
  ok('no secrets', !/\$2[aby]\$|token_?key|"password_?hash|public_?token|secret/i.test(texts.join('\n')), texts.join('\n').match(/.{60}(\$2[aby]\$|token_?key|"password_?hash|public_?token|secret).{20}/i)?.[0]);
  // The dashboard.
  const page = await s.ask('GET', '/_/');
// What the client sends from a page at another address: the browser asks first whether it may.
  const asked = await s.ask('OPTIONS', '/api/pbvex/realtime/session', undefined, undefined, { origin: 'http://localhost:5173', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,cache-control,content-type' });
  const may = (asked.headers.get('access-control-allow-headers') ?? '').toLowerCase().split(/, */);
  same('live queries from another address', ['authorization', 'cache-control', 'content-type'].filter((h) => !may.includes(h)), []);
  same('dashboard', [page.status, page.headers.get('content-type')?.split(';')[0], page.headers.get('cache-control'), page.headers.get('x-content-type-options'), page.headers.get('referrer-policy'), page.headers.get('content-security-policy')], [200, 'text/html', 'no-cache', 'nosniff', 'no-referrer', "frame-ancestors 'none'"]);
  const moved = await s.ask('GET', '/_'); same('/_', [moved.status, moved.headers.get('location')], [308, '/_/']);
  same('index.html', (await s.ask('GET', '/_/index.html')).text, page.text); same('no fallback', (await s.ask('GET', '/_/nope')).status, 404); same('no writes', (await s.ask('POST', '/_/', {})).status, 405);
  same('not modified', (await s.ask('GET', '/_/', undefined, undefined, { 'if-none-match': page.headers.get('etag') })).status, 304);
  await s.stop();
  for (const [flags, status] of [[['--admin-ui=false'], 404], [['--admin-ui', 'false'], 404], [['--admin-ui', 'true', '--dev', 'false'], 200], [['--admin-ui', '--indexFallback', 'false'], 200]]) { const t = await serve(flags); same(flags.join(' '), [(await t.ask('GET', '/_/index.html')).status, (await t.admin('GET', 'settings')).json.dev], [status, false]); await t.stop(); }
  // Without the dashboard there is only a page for the links in emails, and the app's own page comes first.
  const bare = await serve(['--admin-ui=false', '--indexFallback', 'true']); const plain = await bare.ask('GET', '/_/');
  same('page for links', [plain.status, plain.headers.get('content-type')?.split(';')[0], /default-src 'none'/.test(plain.headers.get('content-security-policy')), plain.headers.get('referrer-policy'), (await bare.ask('GET', '/_/_app/version.json')).status, (await bare.ask('POST', '/_/', {})).status], [200, 'text/html', true, 'no-referrer', 404, 405]);
  await bare.stop();
  const says = (...args) => { try { return execFileSync(binary, args, { encoding: 'utf8', stdio: 'pipe', timeout: 10000 }); } catch (e) { return e.stderr; } };
  same('other values of a switch', [says('serve', '--admin-ui=maybe'), says('serve', '--admin-ui', 'maybe').includes("doesn't get certificates")], ['Error: invalid value for --admin-ui\n', true]);
  ok('help tells how', says('--help').includes('--admin-ui true or --admin-ui=true'));
}

async function limits() {
  const [s, p] = await Promise.all([serve(), serve(['--trustedProxies', '127.0.0.0/8'])]);
  const guess = (t, headers, who = 'root@example.com', group = '_superusers') => t.signIn(group, who, 'wrong password', headers);
  // Without trusted proxies the header changes nothing, so making up addresses doesn't help.
  const codes = []; let last; for (let i = 0; i < 13; i++) { last = await guess(s, { 'x-forwarded-for': `9.9.9.${i}` }); codes.push(last.status); }
  same('wrong passwords', codes, [...Array(10).fill(400), 429, 429, 429]);
  ok('how long to wait', Number(last.headers.get('retry-after')) > 0 && Number(last.headers.get('retry-after')) <= 300 && last.json.message.startsWith('Too many failed attempts. Try again in '), [last.headers.get('retry-after'), last.json]);
  same('the right password waits too', (await s.signIn('_superusers', 'root@example.com', 'password1234')).status, 429);
  same('tokens still work', (await s.admin('GET', 'overview')).status, 200);
  const unknown = []; for (let i = 0; i < 11; i++) unknown.push((await guess(s, {}, 'nobody@example.com', 'users')).status);
  // Somebody with a stolen token can't guess the password through the account's own page.
  const made = await s.ask('POST', '/api/collections/users/records', { email: 'own@example.com', password: 'password1', passwordConfirm: 'password1' });
  const mine = (await s.signIn('users', 'own@example.com', 'password1')).json;
  const change = async (oldPassword) => (await s.ask('PATCH', `/api/collections/users/records/${mine.record.id}`, { oldPassword, password: 'password2', passwordConfirm: 'password2' }, mine.token)).status;
  const own = []; for (let i = 0; i < 12; i++) own.push(await change(`wrong${i}`));
  same('guessing the old password', [made.status, own, await change('password1')], [200, [...Array(10).fill(400), 429, 429], 429]);
  same('unknown accounts look the same', unknown, [...Array(10).fill(400), 429]);
  ok('a hint about proxies, once', s.log.split('--trustedProxies').length === 2, s.log);
  // Behind a trusted proxy, each client counts for itself, and what a client sends itself doesn't.
  const from = (ip) => ({ 'x-forwarded-for': ip });
  const attack = []; for (let i = 0; i < 12; i++) attack.push((await guess(p, from(`7.7.7.${i}, 5.5.5.5`))).status);
  same('an attacker behind the proxy', attack, [...Array(10).fill(400), 429, 429]);
  same('the owner elsewhere', (await p.signIn('_superusers', 'root@example.com', 'password1234', from('6.6.6.6'))).status, 200);
  // Many addresses: the owner still gets in from a new one.
  await Promise.all(Array.from({ length: 60 }, (_, i) => guess(p, from(`4.4.4.${i}`))));
  same('guessing from many addresses', [(await guess(p, from('3.3.3.3'))).status, (await guess(p, from('3.3.3.3'))).status, (await p.signIn('_superusers', 'root@example.com', 'password1234', from('2.2.2.2'))).status, (await guess(p, from('6.6.6.6'))).status, (await guess(p, from('6.6.6.6'))).status], [400, 429, 200, 400, 400]);
  await Promise.all([s.stop(), p.stop()]);
}

async function deploying() {
  const s = await serve();
  await s.deploy();
  await s.ask('POST', '/api/pbvex/call', { name: nameOf('data.add'), args: { items: [{ n: 777123, group: 'secret text' }] } });
  const items = (m) => m.schema.tables.find((t) => t.tableName === 'items');
  // The manifest and the bundle have to agree on functions only, so a schema alone can change.
  const misfit = await s.deploy((m) => { m.deploymentId = 'dep_misfit'; items(m).fields.rank = { type: 'string' }; });
  same('a schema that documents don\'t fit', [misfit.status, misfit.json.code], [400, 'activation_failed']);
  ok('its message', misfit.json.message.startsWith('Activation failed: table "items" has a document that doesn\'t fit the new schema: field "rank": missing, expected a string') && misfit.json.message.includes('migration') && !/777123|secret text|SELECT|t_items/.test(misfit.json.message), misfit.json.message);
  const noted = (await s.admin('GET', `logs?requestId=${misfit.json.requestId}`)).json.entries;
  ok('the log has it too', noted.some((e) => e.message === 'PBVex deployment refused' && e.fields.error.includes('"items"')), noted);
  const invalid = await s.upload((m) => { m.deploymentId = 'dep_invalid'; items(m).indexes.push({ name: 'by_nope', fields: ['nope'] }); });
  ok('an invalid manifest', invalid.status === 400 && invalid.json.message.startsWith('Invalid deployment upload: ') && invalid.json.message.length > 40, invalid.json);
  const hash = await s.ask('POST', '/api/pbvex/deployments', { ...artifact, sha256: '0'.repeat(64) }, s.root); same('a wrong hash', [hash.status, hash.json.code], [400, 'bundle_hash_mismatch']);
  const denied = await s.ask('POST', '/api/pbvex/deployments/dep_misfit/activate', { atomic: true }); same('strangers learn nothing', [denied.status, denied.json.message.includes('items')], [401, false]);
  same('the old one is still active', (await s.admin('GET', 'overview')).json.activeDeployment.deploymentId, artifact.manifest.deploymentId);
  await s.stop();
}

/** As much of S3 as the server uses, in memory. It doesn't check signatures. */
async function fakeBucket() {
  const objects = new Map();
  const http = createHttpServer(async (q, a) => {
    const chunks = []; for await (const c of q) chunks.push(c);
    const url = new URL(q.url, 'http://x'); const key = decodeURIComponent(url.pathname).replace(/^\/files\/?/, ''); const prefix = url.searchParams.get('prefix') ?? '';
    const reply = (status, body = '') => { a.writeHead(status, { 'content-length': Buffer.byteLength(body) }); a.end(q.method === 'HEAD' ? undefined : body); };
    if (q.method === 'PUT') { objects.set(key, Buffer.concat(chunks)); return reply(200); }
    if (q.method === 'DELETE') { objects.delete(key); return reply(204); }
    if (url.searchParams.has('list-type')) {
      const found = [...objects.keys()].filter((k) => k.startsWith(prefix));
      if (!url.searchParams.has('delimiter')) return reply(200, `<L>${found.map((k) => `<Contents><Key>${k}</Key><Size>${objects.get(k).length}</Size></Contents>`).join('')}</L>`);
      const [dirs, rest] = [found.filter((k) => k.slice(prefix.length).includes('/')), found.filter((k) => !k.slice(prefix.length).includes('/'))];
      return reply(200, `<L>${rest.map((k) => `<Contents><Key>${k}</Key></Contents>`).join('')}${[...new Set(dirs.map((k) => prefix + k.slice(prefix.length).split('/')[0] + '/'))].map((k) => `<CommonPrefixes><Prefix>${k}</Prefix></CommonPrefixes>`).join('')}</L>`);
    }
    if (!objects.has(key)) return reply(404);
    const range = /bytes=(\d+)-(\d+)/.exec(q.headers.range ?? '');
    return range ? reply(206, objects.get(key).subarray(+range[1], +range[2] + 1)) : reply(200, objects.get(key));
  });
  await new Promise((done) => http.listen(0, '127.0.0.1', done));
  const S = 'PBVEX_HOST_STORAGE_S3_';
  return { objects, close: () => { http.closeAllConnections(); http.close(); }, has: (id) => objects.has(`storage/${id}/blob`), marker: 'storage/.pbvex-server',
    env: { [`${S}ENABLED`]: 'true', [`${S}BUCKET`]: 'files', [`${S}REGION`]: 'auto', [`${S}ENDPOINT`]: `http://127.0.0.1:${http.address().port}`, [`${S}ACCESS_KEY`]: 'k', [`${S}SECRET`]: 's', [`${S}FORCE_PATH_STYLE`]: 'true' } };
}

/** Servers on one database share its bucket, also when they start together. */
async function together(quick, b, { put, remove, until, OTHER, COPY, times }) {
  b.objects.clear();
  const url = databases.shift(), scratch = mkdtempSync(join(tmpdir(), 'pbvex-admin-')); execFileSync(binary, ['superuser', 'create', 'root@example.com', 'password1234', '--dir', scratch], { env: { ...process.env, PBVEX_DATABASE_URL: url } });
  const servers = await Promise.all([1, 2, 3].map(() => serve(quick, b.env, {}, url)));
  const more = []; const ids = [];
  for (let i = 0; i < 4; i++) { ids.push(await put(servers[i % 3], `file ${i}`)); more.push(await serve(quick, b.env, {}, url)); }
  const all = [...servers, ...more]; const last = await put(all.at(-1), 'kept');
  for (const [i, id] of ids.entries()) same('a server deletes what another one stored', await remove(all[(i + 1) % all.length], id), 204);
  ok('servers on one database share a bucket', await until(() => ids.every((id) => !b.has(id))) && b.has(last), [...b.objects.keys()]);
  await sleep(2200);
  same('and don\'t take each other for strangers', all.map((s) => times(s, OTHER) + times(s, COPY)), all.map(() => 0));
  await Promise.all(all.map((s) => s.stop())); b.objects.clear(); rmSync(scratch, { recursive: true, force: true });
}

async function storage() {
  const b = await fakeBucket(); const quick = ['--storageCleanupInterval', '1s'];
  const put = async (s, text) => { const { path } = (await s.admin('POST', 'files/upload', {})).json; const r = await s.ask('POST', path, new TextEncoder().encode(text), undefined, { 'content-type': 'text/plain' }); return r.json.storageId; };
  const remove = async (s, id) => (await s.admin('DELETE', `files/${id}`)).status;
  const read = async (s, id) => (await s.ask('GET', (await s.admin('POST', `files/${id}/link`, {})).json.path)).text;
  const until = async (f) => { for (let i = 0; i < 100 && !f(); i++) await sleep(50); return f(); };
  const OTHER = 'belongs to a server with another data directory'; const COPY = 'with a copy of the same data directory';
  const times = (s, text) => s.log.split(text).length - 1;
  // A bucket that was in use before servers left a marker, with a file that nobody here knows.
  const strange = `pbv_${'a'.repeat(32)}`; b.objects.set(`storage/${strange}/blob`, Buffer.from('older'));
  const a = await serve(quick, b.env);
  ok('a server marks its bucket', b.objects.has(b.marker));
  const [a1, a2, a3] = [await put(a, 'one'), await put(a, 'two'), await put(a, 'three')];
  ok('unknown files are told of', await until(() => a.log.includes("doesn't know")), a.log);
  // Another data directory on the same bucket.
  const o = await serve(quick, b.env); const o1 = await put(o, 'other'); const o2 = await put(o, 'kept'); await sleep(2600);
  same('two servers leave each other\'s files alone', [strange, a1, a2, a3, o1, o2].map(b.has), Array(6).fill(true));
  same('the second one says so once', [times(o, OTHER), times(a, OTHER), times(a, COPY)], [1, 0, 0]);
  same('what the second one deletes stays in the bucket', [await remove(o, o1), (await o.ask('GET', `/api/pbvex/admin/files`, undefined, o.root)).json.files.length, b.has(o1)], [204, 1, true]);
  same('the owner still deletes its own', [await remove(a, a3), await until(() => !b.has(a3))], [204, true]);
  // Without the marker the bucket goes to whoever asks first.
  await a.end(); b.objects.delete(b.marker);
  ok('another server can take over', await until(() => !b.has(o1)) && b.has(o2) && b.has(a1), [...b.objects.keys()]);
  await o.stop(); b.objects.delete(b.marker);
  if (databases && !process.env.PBVEX_TEST_COPY) { console.log('not tested: copies of a database, for want of PBVEX_TEST_COPY'); await a.stop(); if (!process.env.ONE_SERVER) await together(quick, b, { put, remove, until, OTHER, COPY, times }); return b.close(); }
  // The same data directory twice, as when somebody tries out a backup while the server runs.
  const again = await serve(quick, b.env, a); const copy = await serve(quick, b.env, a);
  // Deleted at once, before either can know of the other.
  await remove(copy, a1); await remove(again, a2);
  const late = await put(again, 'after the copy'); const theirs = await put(copy, 'from the copy');
  ok('both notice', await until(() => times(again, COPY) && times(copy, COPY)), [again.log, copy.log]);
  await sleep(3500);
  same('a copy takes no files from the original, nor the other way', [a1, a2, late, theirs].map(b.has), Array(4).fill(true));
  same('the original still has it', [await read(again, a1), await read(copy, a2), times(again, COPY), times(copy, COPY)], ['one', 'two', 1, 1]);
  // Restoring a backup: the first server is gone, and the copy goes on in a new place.
  await again.end(); await copy.stop();
  const back = await serve(quick, b.env, a);
  same('a restored backup works', [await read(back, a1), await remove(back, a2), await until(() => !b.has(a2)), [a1, late, theirs, strange].map(b.has), times(back, COPY) + times(back, OTHER)], ['one', 204, true, Array(4).fill(true), 0]);
  await Promise.all([back.stop(), again.stop(), a.stop()]);
  if (databases && !process.env.ONE_SERVER) await together(quick, b, { put, remove, until, OTHER, COPY, times }); b.close();
}

/** A mail server that keeps what it gets. */
async function fakeMail() {
  const got = [];
  const server = createServer((c) => {
    let data = null; c.setEncoding('utf8'); c.write('220 test\r\n'); c.on('error', () => {});
    c.on('data', (text) => { for (const line of text.split('\r\n').slice(0, -1)) {
      if (data !== null) { if (line === '.') { got.push(data); data = null; c.write('250 ok\r\n'); } else data += `${line}\n`; } else if (line === 'DATA') { data = ''; c.write('354 go\r\n'); } else if (line === 'QUIT') c.end('221 bye\r\n'); else c.write('250 ok\r\n');
    } });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { got, close: () => server.close(), env: { PBVEX_SMTP_HOST: '127.0.0.1', PBVEX_SMTP_PORT: String(server.address().port), PBVEX_SMTP_SENDER_ADDRESS: 'app@example.com' } };
}

/** An OpenID Connect provider where the code is the email address of whoever signs in. */
async function fakeProvider() {
  const seen = [];
  const server = createHttpServer(async (q, a) => {
    let body = ''; for await (const c of q) body += c;
    a.setHeader('content-type', 'application/json');
    if (q.url === '/token') { const f = new URLSearchParams(body); seen.push([f.get('client_id'), f.get('client_secret')]); a.end(JSON.stringify({ access_token: f.get('code') })); } else { const email = q.headers.authorization.slice(7); a.end(JSON.stringify({ sub: `id-${email}`, email, email_verified: true })); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { seen, close: () => { server.closeAllConnections(); server.close(); }, urls: { authURL: `${url}/auth`, tokenURL: `${url}/token`, userInfoURL: `${url}/user` } };
}

async function signing() {
  const [post, site] = await Promise.all([fakeMail(), fakeProvider()]);
  const s = await serve([], post.env); const bare = await serve();
  const change = (settings, group = 'users', t = s) => t.admin('PATCH', `groups/${group}`, { settings });
  const refuse = async (what, settings, message, group, t) => { const r = await change(settings, group, t); same(what, [r.status, r.json.code, r.json.message], [400, 'bad_request', message]); };
  const person = (email) => ({ email, password: 'password1234', passwordConfirm: 'password1234' });
  const signUp = (email, group = 'users', token) => s.ask('POST', `/api/collections/${group}/records`, person(email), token);
  const oauth = (code) => s.ask('POST', '/api/collections/users/auth-with-oauth2', { provider: 'oidc', code, codeVerifier: 'x', redirectURL: 'http://127.0.0.1/' });
  const settings = async (i) => (await s.admin('GET', 'groups')).json.groups[i].settings;
  const plain = { password: { enabled: true }, otp: { enabled: false, duration: 180, length: 8 }, mfa: { enabled: false, duration: 600 }, oauth2: { enabled: false, providers: [] } };
  same('settings at first', [await settings(0), await settings(1)], [{ signUp: 'closed', selfDelete: true, ...plain }, { signUp: 'open', selfDelete: true, ...plain }]);
  // Nobody becomes an administrator by asking.
  same('administrators can\'t sign up', [(await signUp('evil@example.com', '_superusers')).status, (await s.admin('GET', 'groups')).json.groups[0].accounts], [403, 1]);
  same('an administrator adds another', (await signUp('second@example.com', '_superusers', s.root)).status, 200);
  const ann = await signUp('ann@example.com'); same('anybody signs up', ann.status, 200);
  const annToken = (await s.signIn('users', 'ann@example.com', 'password1234')).json.token;
  same('a user can\'t add an administrator', (await signUp('evil@example.com', '_superusers', annToken)).status, 403);

  // Other sites.
  const oidc = { name: 'oidc', clientId: 'app', clientSecret: 'very-secret-value', displayName: 'Work', ...site.urls };
  const on = await change({ oauth2: { enabled: true, providers: [oidc, { name: 'google', clientId: 'g', clientSecret: 'other-secret' }] } });
  const shown = { name: 'oidc', clientId: 'app', displayName: 'Work', hasSecret: true, ...site.urls }; const google = { name: 'google', clientId: 'g', displayName: 'Google', hasSecret: true, authURL: '', tokenURL: '', userInfoURL: '' };
  same('providers', [on.status, on.json.settings?.oauth2, on.json.signIn?.oauth2], [200, { enabled: true, providers: [shown, google] }, ['oidc', 'google']]);
  same('sign-in page', (await s.ask('GET', '/api/collections/users/auth-methods')).json.oauth2.providers.map((p) => p.displayName), ['Work', 'Google']);
  const bob = await oauth('bob@example.com'); same('a new account through a site', [bob.status, bob.json.meta?.isNew, site.seen], [200, true, [['app', 'very-secret-value']]]);
  // What was read can be sent back, and keeps the secrets.
  same('sending back what was read', [(await change({ oauth2: on.json.settings.oauth2 })).status, (await oauth('bob@example.com')).status, site.seen.at(-1)], [200, 200, ['app', 'very-secret-value']]);
  const changed = await change({ signUp: 'closed' }); same('closed', [changed.status, changed.json.settings.signUp, changed.json.settings.oauth2.enabled], [200, 'closed', true]);
  same('nobody signs up', [(await signUp('late@example.com')).status, (await signUp('late@example.com', 'users', annToken)).status], [403, 403]);
  same('nor through a site', [(await oauth('late@example.com')).status, (await oauth('bob@example.com')).status, (await oauth('ann@example.com')).status], [400, 200, 200]);
  same('administrators still add accounts', (await signUp('added@example.com', 'users', s.root)).status, 200);

  // Codes and a second step.
  same('codes', (await change({ otp: { enabled: true, length: 10 } })).json.settings.otp, { enabled: true, duration: 180, length: 10 });
  const code = async (email, more = {}) => {
    const before = post.got.length; const { otpId } = (await s.ask('POST', '/api/collections/users/request-otp', { email })).json;
    for (let i = 0; i < 40 && post.got.length === before; i++) await sleep(50);
    const digits = post.got.slice(before).flatMap((m) => m.split('\n\n').map((part) => Buffer.from(part, 'base64').toString())).join(' ').match(/(?<![0-9])[0-9]{10}(?![0-9])/)?.[0];
    return [digits?.length, (await s.ask('POST', '/api/collections/users/auth-with-otp', { otpId, password: digits ?? '0000000000', ...more })).status];
  };
  same('a code signs in', await code('added@example.com'), [10, 200]);
  same('a code makes no account', [await code('late@example.com'), (await s.admin('GET', 'accounts?group=users')).json.total], [[undefined, 400], 3]);
  same('a second step', (await change({ mfa: { enabled: true, duration: 300 } })).json.settings.mfa, { enabled: true, duration: 300 });
  await s.ask('POST', '/api/collections/users/records', { ...person('both@example.com'), verified: true }, s.root);
  const half = await s.signIn('users', 'both@example.com', 'password1234'); const { mfaId } = half.json;
  same('needs both', [half.status, await code('both@example.com', { mfaId })], [401, [10, 200]]);

  // Settings that would keep everybody out.
  await refuse('no way in', { password: { enabled: false }, otp: { enabled: false }, mfa: { enabled: false }, oauth2: { enabled: false } }, 'Nobody could sign in with these settings. Leave at least one way enabled.');
  await refuse('one way and two steps', { password: { enabled: false }, otp: { enabled: false } }, 'A second step needs two ways to sign in, or nobody could finish.');
  await refuse('administrators without a password', { password: { enabled: false }, otp: { enabled: true } }, 'Administrators must be able to sign in with a password.', '_superusers');
  await refuse('administrators with half a second step', { mfa: { enabled: true } }, "Administrators need one-time codes for a second step. Other sites don't count, because the dashboard can't sign in with them.", '_superusers');
  await refuse('administrators with a password and another site', { mfa: { enabled: true }, oauth2: { enabled: true, providers: [{ name: 'google', clientId: 'g', clientSecret: 'other-secret' }] } }, "Administrators need one-time codes for a second step. Other sites don't count, because the dashboard can't sign in with them.", '_superusers');
  await refuse('codes without mail', { otp: { enabled: true }, mfa: { enabled: true } }, "Administrators need one-time codes for a second step. Other sites don't count, because the dashboard can't sign in with them. One-time codes don't count, because this server has no mail server to send them.", '_superusers', bare);
  await refuse('only codes without mail', { otp: { enabled: true }, password: { enabled: false } }, "Nobody could sign in with these settings. Leave at least one way enabled. One-time codes don't count, because this server has no mail server to send them.", 'users', bare);
  await refuse('sites without a site', { oauth2: { enabled: true } }, 'settings.oauth2 needs at least one provider before it can be enabled.', 'users', bare);
  await refuse('administrators signing up', { signUp: 'open' }, 'Only administrators can add administrators.', '_superusers');
  // Wrong values.
  const providers = (...list) => ({ oauth2: { providers: list } });
  await refuse('deleting oneself', { selfDelete: 'no' }, 'settings.selfDelete must be true or false.'); await refuse('administrators who can\'t delete', { selfDelete: false }, 'Administrators can always delete accounts.', '_superusers');
  await refuse('sign-up', { signUp: true }, 'settings.signUp must be "open" or "closed".');
  await refuse('unknown setting', { singUp: 'open' }, 'Unknown member "singUp" in settings.');
  await refuse('unknown member', { otp: { size: 6 } }, 'Unknown member "size" in settings.otp.');
  await refuse('a short code', { otp: { length: 4 } }, 'settings.otp.length must be a whole number from 6 to 32.');
  await refuse('half a second', { otp: { duration: 30.5 } }, 'settings.otp.duration must be a whole number from 10 to 86400.');
  await refuse('enabled as text', { mfa: { enabled: 'yes' } }, 'settings.mfa.enabled must be true or false.');
  await refuse('unknown provider', providers({ name: 'myspace' }), 'Unknown provider "myspace". Known are google, github, discord, microsoft, oidc, oidc2 and oidc3.');
  await refuse('no secret', providers({ name: 'github', clientId: 'x' }), 'github needs a clientSecret.');
  await refuse('no addresses', providers({ name: 'oidc2', clientId: 'x', clientSecret: 'y' }), 'oidc2 needs authURL.');
  await refuse('twice', providers({ name: 'google' }, { name: 'google' }), 'The provider google is there twice.');
  await refuse('without TLS', providers({ name: 'oidc', tokenURL: 'http://example.com/token' }), 'oidc.tokenURL must be an https address.');
  await refuse('sending the secret elsewhere', providers({ name: 'oidc', tokenURL: 'https://example.com/token' }), 'oidc needs its clientSecret again when tokenURL changes.');
  same('nothing to change', (await s.admin('PATCH', 'groups/users', {})).status, 400);
  same('nothing changed', (await settings(1)), { signUp: 'closed', selfDelete: true, password: { enabled: true }, otp: { enabled: true, duration: 180, length: 10 }, mfa: { enabled: true, duration: 300 }, oauth2: { enabled: true, providers: [shown, google] } });
  same('open again', [(await change({ signUp: 'open' })).json.settings.signUp, (await signUp('late@example.com')).status], ['open', 200]);
  // The command line gives administrators their way back in.
  same('a second step for administrators', (await change({ otp: { enabled: true }, mfa: { enabled: true } }, '_superusers')).status, 200);
  const first = (await s.signIn('_superusers', 'root@example.com', 'password1234')).status;
  // PGlite has one connection, which the server has.
  if (!process.env.ONE_SERVER) {
    execFileSync(binary, ['superuser', 'password-only', '--dir', s.data], { stdio: 'pipe', env: { ...process.env, ...(s.database ? { PBVEX_DATABASE_URL: s.database } : {}) } });
    same('and without again', [first, (await s.signIn('_superusers', 'root@example.com', 'password1234')).status], [401, 200]);
  }
  const texts = [s.log, on.text, ...await Promise.all(['groups', 'logs?limit=200', 'settings'].map(async (p) => (await s.admin('GET', p)).text))].join('\n');
  ok('changes are logged, secrets are nowhere', s.log.includes('"group.settings"') && !texts.includes('very-secret-value') && !texts.includes('other-secret') && !texts.includes('clientSecret'), s.log.slice(-800));
  await Promise.all([s.stop(), bare.stop()]); post.close(); site.close();
}

const parts = { signing, storage, access, documents, functions, rest, limits, deploying };
const wanted = process.argv.slice(3);
await Promise.all(Object.entries(parts).filter(([k]) => !wanted.length || wanted.includes(k)).map(async ([k, f]) => { const start = Date.now(); try { await f(); } catch (e) { failures.push(k); console.log(`FAIL ${k}: ${e.stack}`); } console.log(`${k}: ${((Date.now() - start) / 1000).toFixed(1)} s`); }));
await Promise.all([...running].map((s) => { if (!s.alive()) { failures.push('a server ended by itself'); console.log(`FAIL a server ended by itself: ${s.log.slice(-1500)}`); } return s.stop(); }));
console.log(failures.length ? `${failures.length} of ${checks} checks failed` : `ok: ${checks} checks`);
process.exit(failures.length ? 1 : 0);
