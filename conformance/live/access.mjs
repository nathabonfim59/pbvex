// Checks who may do what: every route with every kind of caller, and that nobody gets more than the table says.
// usage: node access.mjs SERVER_BINARY ARTIFACT.json [PART...]
// It starts servers of its own on free ports, each with a new directory, and stops them again.
// PBVEX_TEST_DATABASES can list empty Postgres databases, with spaces between them: each test takes the next one, with two
// servers on it, and whatever administrators do goes to the other server than what everybody else does. It needs `psql`.
// ONE_SERVER=1 tells it that they are PGlite, which has one connection and so takes one server.
// The table has to name every route in ../../server/src, so a new route fails the test until somebody says who may use it.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer, request as httpRequest } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';

const [binary, artifactPath, ...wanted] = process.argv.slice(2);
if (!binary || !artifactPath) { console.error('usage: node access.mjs SERVER_BINARY ARTIFACT.json [PART...]'); process.exit(2); }
const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
const nameOf = (end) => artifact.manifest.functions.find((f) => `${f.modulePath.replace(/^pbvex\/|\.ts$/g, '')}.${f.exportName}` === end).name;
const failures = []; let checks = 0;
const fail = (what, text) => { failures.push(what); console.log(`FAIL ${what}${text ? `\n  ${text}` : ''}`); };
const same = (what, got, want) => { checks++; const [a, b] = [JSON.stringify(got), JSON.stringify(want)]; if (a !== b) fail(what, `got  ${a?.slice(0, 500)}\n  want ${b?.slice(0, 500)}`); };
const ok = (what, yes, seen) => { checks++; if (!yes) fail(what, `got ${JSON.stringify(seen)?.slice(0, 500)}`); };
const freePort = () => new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const PASSWORD = 'password1234'; const DEPLOY_TOKEN = 'dev-deploy-token-for-tests-0123456789';
const USERS = '/api/collections/users'; const ADMINS = '/api/collections/_superusers'; const FILES = '/api/pbvex/storage';
let count = 0; const newEmail = () => `person${++count}@example.com`;
const person = (more = {}) => ({ email: newEmail(), password: PASSWORD, passwordConfirm: PASSWORD, ...more });

const databases = process.env.PBVEX_TEST_DATABASES?.split(' ').filter(Boolean);
/** What the server's command line runs with: the server writes to `url`, or to a file if there is none. */
const around = (url, env = {}) => { const all = { ...process.env, ...env }; delete all.PBVEX_DATABASE_URL; if (url) all.PBVEX_DATABASE_URL = url; return { env: all }; };
const quoted = (text) => `'${text.replaceAll("'", "''")}'`;
/** Runs a statement in the database of a server, beside it. A query gives one text in each row. */
function sql(data, url, text) {
  if (url) return execFileSync('psql', ['-qAt', '-R', '\x1e', '-v', 'ON_ERROR_STOP=1', url, '-c', text]).toString().trim().split('\x1e').filter(Boolean);
  const db = new DatabaseSync(join(data, 'pbvex.db')); try { return db.prepare(text).all().map((r) => Object.values(r)[0]); } finally { db.close(); }
}

const running = new Set();
/** Starts a server. `prepare` gets the data directory, one for the test, and the database's address, while no server uses them. */
async function serve({ flags = [], env = {}, prepare, deploy = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pbvex-access-')); const data = join(dir, 'data');
  const database = databases?.shift(); if (databases && !database) throw new Error('PBVEX_TEST_DATABASES lists too few databases');
  if (prepare) await prepare(data, dir, database);
  execFileSync(binary, ['superuser', 'upsert', 'root@example.com', PASSWORD, '--dir', data], around(database));
  const port = await freePort();
  const child = spawn(binary, ['serve', '--http', `127.0.0.1:${port}`, '--dir', data, '--publicDir', join(dir, 'public'), ...flags], { ...around(database, env), stdio: ['ignore', 'ignore', 'pipe'] });
  const s = { url: `http://127.0.0.1:${port}`, port, log: '', dir, data, database, pid: child.pid };
  child.stderr.on('data', (b) => { s.log += b; });
  let over = false; child.on('exit', () => { over = true; });
  s.alive = () => !over;
  s.stop = async () => { if (!over) { child.kill('SIGTERM'); for (let i = 0; i < 100 && !over; i++) await sleep(50); if (!over) child.kill('SIGKILL'); } running.delete(s); rmSync(dir, { recursive: true, force: true }); };
  running.add(s);
  for (let i = 0; i < 200; i++) { if (over) throw new Error(`the server ended: ${s.log}`); try { if ((await fetch(`${s.url}/api/health`)).ok) break; } catch { /* not yet */ } await sleep(50); }
  let desk = s.url;
  if (database && !process.env.ONE_SERVER) {
    const other = await freePort(); desk = `http://127.0.0.1:${other}`;
    const second = spawn(binary, ['serve', '--http', `127.0.0.1:${other}`, '--dir', join(dir, 'data'), '--publicDir', join(dir, 'public'), ...flags], { ...around(database, env), stdio: ['ignore', 'ignore', 'pipe'] });
    second.stderr.on('data', (b) => { s.log += b; }); child.on('exit', () => second.kill('SIGTERM'));
    for (let i = 0; i < 200; i++) { try { if ((await fetch(`${desk}/api/health`)).ok) break; } catch { /* not yet */ } await sleep(50); }
  }
  s.desk = desk;
  s.ask = async (method, path, body, token, headers = {}) => {
    const plain = body === undefined || body instanceof Uint8Array;
    const r = await fetch((token && token === s.root && !path.includes('/realtime') ? desk : s.url) + path, { method, redirect: 'manual', headers: { ...(plain ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: plain ? body : JSON.stringify(body) });
    if (r.headers.get('content-type')?.startsWith('text/event-stream')) { await r.body.cancel(); return { status: r.status, json: null, text: '', headers: r.headers }; }
    const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* no JSON */ }
    return { status: r.status, json, text, headers: r.headers };
  };
  s.signIn = (identity, password = PASSWORD, group = 'users', more = {}) => s.ask('POST', `/api/collections/${group}/auth-with-password`, { identity, password, ...more });
  s.root = (await s.signIn('root@example.com', PASSWORD, '_superusers')).json.token;
  s.admin = (method, path, body) => s.ask(method, `/api/pbvex/admin/${path}`, body, s.root);
  s.settings = (settings, group = 'users') => s.admin('PATCH', `groups/${group}`, { settings });
  s.call = (end, args = {}, token) => s.ask('POST', '/api/pbvex/call', { name: nameOf(end), args }, token);
  /** A new account with its token, made by an administrator. */
  s.account = async (more = {}, group = 'users') => {
    const p = person(more); const r = await s.ask('POST', `/api/collections/${group}/records`, p, s.root);
    if (r.status !== 200) throw new Error(`no account: ${r.text}`);
    return { ...p, id: r.json.id, token: (await s.signIn(p.email, PASSWORD, group)).json.token };
  };
  /** Changes something, so that live queries run again. */
  s.poke = async () => same('a change', (await s.call('data.add', { items: [{ n: 1, group: 'x' }] })).status, 200);
  s.who = async (token) => (await s.call('things.who', {}, token)).json.result?.subject ?? null;
  if (deploy) {
    const a = structuredClone(artifact); a.manifest.cronJobs = [{ name: 'later', schedule: '0 0 30 2 *', functionName: nameOf('things.later'), args: { ms: 1, text: 'from cron' } }];
    const up = await s.ask('POST', '/api/pbvex/deployments', a, s.root); s.deployment = up.json?.deploymentId;
    const on = await s.ask('POST', `/api/pbvex/deployments/${s.deployment}/activate`, { atomic: true }, s.root);
    if (on.status !== 200) throw new Error(`no deployment: ${up.text} ${on.text}`);
  }
  return s;
}

/** A mail server that keeps what it gets, decoded. */
async function fakeMail() {
  const got = []; const sockets = new Set();
  const server = createServer((c) => {
    sockets.add(c); let data = null; c.setEncoding('utf8'); c.write('220 test\r\n'); c.on('error', () => {});
    c.on('data', (text) => { for (const line of text.split('\r\n').slice(0, -1)) {
      if (data !== null) { if (line === '.') { got.push(data.text); data = null; c.write('250 ok\r\n'); } else data.text += `${line}\n`; } else if (line === 'DATA') { data = { text: '' }; c.write('354 go\r\n'); } else if (line === 'QUIT') c.end('221 bye\r\n'); else c.write('250 ok\r\n');
    } });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const read = (raw) => raw.split('\n\n').map((part) => Buffer.from(part, 'base64').toString()).join(' ');
  /** Does something, and returns what `pattern` finds in the message that it causes. */
  const caused = async (act, to, pattern) => {
    const before = got.length; const answer = await act();
    for (let i = 0; i < 100; i++) { for (const raw of got.slice(before)) { const hit = raw.includes(to) && read(raw).match(pattern); if (hit) return [hit[0], answer]; } await sleep(30); }
    return ['', answer];
  };
  return {
    env: { PBVEX_SMTP_HOST: '127.0.0.1', PBVEX_SMTP_PORT: String(server.address().port), PBVEX_SMTP_SENDER_ADDRESS: 'app@example.com' },
    token: async (act, to) => (await caused(act, to, /eyJ[\w-]+\.[\w-]+\.[\w-]+/))[0],
    code: (act, to) => caused(act, to, /(?<!\d)\d{8}(?!\d)/),
    count: (to) => got.filter((raw) => raw.includes(to)).length,
    close: () => { for (const c of sockets) c.destroy(); server.close(); },
  };
}

/** Another site to sign in with, where the code says who comes: JSON of what the site tells about them. */
async function fakeSite() {
  const server = createHttpServer(async (q, a) => {
    let body = ''; for await (const c of q) body += c;
    a.setHeader('content-type', 'application/json');
    if (q.url.endsWith('/token')) a.end(JSON.stringify({ access_token: Buffer.from(new URLSearchParams(body).get('code')).toString('hex') }));
    else a.end(Buffer.from(q.headers.authorization.slice(7), 'hex'));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, close: () => { server.closeAllConnections(); server.close(); }, provider: (name, path = '') => ({ name, clientId: 'app', clientSecret: 'very-secret-value', authURL: `${url}${path}/auth`, tokenURL: `${url}${path}/token`, userInfoURL: `${url}${path}/user` }) };
}
const throughSite = (s, provider, about, token, group = 'users', more = {}) => s.ask('POST', `/api/collections/${group}/auth-with-oauth2`, { provider, code: JSON.stringify(about), codeVerifier: 'x', redirectURL: 'http://127.0.0.1/', ...more }, token);

/** Adds a group next to `users`, which only an import could do. */
const addGroup = (id, name, change = () => {}, fields) => (data, dir, url) => {
  execFileSync(binary, ['migrate', '--dir', data], around(url));
  const [options, known] = ['options', 'fields'].map((c) => sql(data, url, `SELECT ${c} FROM pbvex_groups WHERE name = 'users'`)[0]); const own = JSON.parse(options);
  for (const k of Object.keys(own)) if (own[k]?.secret) own[k].secret = randomBytes(25).toString('hex');
  change(own); sql(data, url, `INSERT INTO pbvex_groups (id, name, options, fields) VALUES (${[id, name, JSON.stringify(own), fields ? JSON.stringify(fields) : known].map(quoted).join(', ')})`);
};

const subscription = (path, args = {}) => ({ id: createHash('sha256').update(`v1:${path}:${JSON.stringify(args)}`).digest('hex'), path, args });
/** Opens a live session and listens to a function without arguments. `seen` are the values it gave. */
async function listen(s, end, token) {
  const stop = new AbortController(); const auth = token ? { authorization: `Bearer ${token}` } : {};
  const r = await fetch(`${s.url}/api/pbvex/realtime/session`, { method: 'POST', headers: { accept: 'text/event-stream', ...auth }, signal: stop.signal });
  const live = { status: r.status, session: '', seen: [], close: () => stop.abort() };
  (async () => { let text = ''; try { for await (const b of r.body) { text += Buffer.from(b).toString(); const parts = text.split('\n\n'); text = parts.pop(); for (const p of parts) { const line = p.split('\n').find((l) => l.startsWith('data:')); if (!line) continue; const d = JSON.parse(line.slice(5)).data; if (d.op === 'session') live.session = d.id; if (d.op === 'message') live.seen.push(d.payload); } } } catch { /* closed */ } })();
  for (let i = 0; i < 100 && !live.session; i++) await sleep(20);
  live.add = (path, by = token, args = {}) => s.ask('POST', '/api/pbvex/realtime/session/subscriptions', { session: live.session, subscribe: [subscription(path, args)] }, by);
  live.until = async (test) => { for (let i = 0; i < 100; i++) { if (live.seen.some(test)) return true; await sleep(20); } return false; };
  if (end) await live.add(nameOf(end));
  return live;
}

// --- the table ---

const OPEN = 200; const IN = 'in';
/** Statuses by caller. Who isn't named gets what `nobody` gets. `in` is any answer that isn't a refusal or a fault. */
const adminsOnly = { nobody: 401, admin: IN }; const deployers = { nobody: 401, admin: IN, deploy: IN };
const accountRules = (good) => ({ nobody: 404, owner: good, admin: good });
const accept = { accept: 'text/event-stream' };
const query = (path) => { const q = subscription(path); return `id=${q.id}&path=${path}&args=%7B%7D`; };

// What it is in the code, method, path, who may, and body. A path or body can be a function of a new account, whose owner then is `owner`.
const TABLE = [
  ['action records', 'GET', `${USERS}/records`, { nobody: 403, admin: OPEN }],
  ['records POST', 'POST', `${USERS}/records`, { nobody: OPEN }, () => person()],
  ['records POST', 'POST', `${ADMINS}/records`, { nobody: 403, admin: OPEN }, () => person()],
  ['records POST', 'POST', '/api/collections/pbc_3142635823/records', { nobody: 403, admin: OPEN }, () => person()],
  ['records GET', 'GET', `${ADMINS}/records`, { nobody: 403, admin: OPEN }],
  ['records GET', 'GET', '/api/collections/staff/records', { nobody: 403, admin: OPEN }],
  ['records GET', 'GET', (t) => `${USERS}/records/${t.id}`, accountRules(OPEN)],
  ['records GET', 'GET', (t) => `/api/collections/staff/records/${t.id}`, { nobody: 404, admin: 404 }],
  ['records GET', 'GET', (t, w) => `/api/collections/staff/records/${w.mia.id}`, { nobody: 404, member: OPEN, admin: OPEN }],
  ['records GET', 'GET', (t, w) => `${ADMINS}/records/${w.rootId}`, { nobody: 404, admin: OPEN }],
  ['records PATCH', 'PATCH', (t) => `${USERS}/records/${t.id}`, accountRules(OPEN), { name: 'New' }],
  ['records PATCH', 'PATCH', (t, w) => `${ADMINS}/records/${w.rootId}`, { nobody: 404, admin: OPEN }, { emailVisibility: false }],
  ['records PATCH', 'PATCH', (t, w) => `${ADMINS}/records/${w.rootId}`, { nobody: 404, admin: 400 }, { password: 'x' }],
  ['records DELETE', 'DELETE', (t) => `${USERS}/records/${t.id}`, accountRules(204)],
  ['records DELETE', 'DELETE', (t) => `${ADMINS}/records/${t.id}`, { nobody: 404 }],
  ['records DELETE', 'DELETE', (t, w) => `${ADMINS}/records/${w.admins.pop().id}`, { nobody: 404, admin: 204 }],
  ['records PATCH', 'PUT', (t) => `${USERS}/records/${t.id}`, { nobody: 404, owner: 405, admin: 405 }, {}],
  ['action auth-methods', 'GET', `${USERS}/auth-methods`, { nobody: OPEN }],
  ['action auth-with-password', 'POST', `${USERS}/auth-with-password`, { nobody: OPEN }, (t) => ({ identity: t.email, password: PASSWORD })],
  ['action auth-with-password', 'POST', `${ADMINS}/auth-with-password`, { nobody: 400 }, (t) => ({ identity: t.email, password: PASSWORD })],
  ['action request-otp', 'POST', `${USERS}/request-otp`, { nobody: 403 }, (t) => ({ email: t.email })],
  ['action auth-with-otp', 'POST', `${USERS}/auth-with-otp`, { nobody: 403 }, { otpId: 'x', password: '12345678' }],
  ['action auth-with-oauth2', 'POST', `${USERS}/auth-with-oauth2`, { nobody: 403 }, { provider: 'google', code: 'x' }],
  ['action auth-refresh', 'POST', `${USERS}/auth-refresh`, { nobody: 401, owner: OPEN, other: OPEN, member: 403, admin: 403 }],
  ['action auth-refresh', 'POST', `${ADMINS}/auth-refresh`, { nobody: 401, owner: 403, other: 403, member: 403, admin: OPEN }],
  ['action impersonate', 'POST', (t) => `${USERS}/impersonate/${t.id}`, { nobody: 403, admin: OPEN }],
  ['action impersonate', 'POST', (t, w) => `${ADMINS}/impersonate/${w.rootId}`, { nobody: 403, admin: OPEN }],
  ['action request-verification', 'POST', `${USERS}/request-verification`, { nobody: 204 }, (t) => ({ email: t.email })],
  ['action request-password-reset', 'POST', `${USERS}/request-password-reset`, { nobody: 204 }, (t) => ({ email: t.email })],
  ['action request-email-change', 'POST', `${USERS}/request-email-change`, { nobody: 401, owner: 204, other: 204, member: 403, admin: 403 }, () => ({ newEmail: newEmail() })],
  ['action confirm-verification', 'POST', `${USERS}/confirm-verification`, { nobody: 400 }, (t) => ({ token: t.token })],
  ['action confirm-password-reset', 'POST', `${USERS}/confirm-password-reset`, { nobody: 400 }, (t) => ({ token: t.token, password: PASSWORD, passwordConfirm: PASSWORD })],
  ['action confirm-email-change', 'POST', `${USERS}/confirm-email-change`, { nobody: 400 }, (t) => ({ token: t.token, password: PASSWORD })],
  ['platform /api/health', 'GET', '/api/health', { nobody: OPEN }],
  ['platform /api/realtime', 'GET', '/api/realtime', { nobody: OPEN }],
  ['popup_stream POST', 'POST', '/api/realtime', { nobody: 404 }, { clientId: 'x', subscriptions: ['@oauth2'] }],
  ['platform /api/oauth2-start', 'GET', '/api/oauth2-start?state=x', { nobody: 404 }],
  ['start_popup POST', 'POST', '/api/oauth2-start', { nobody: 403 }],
  ['platform /api/oauth2-redirect', 'GET', '/api/oauth2-redirect?state=x&code=y', { nobody: OPEN }],
  ['finish_popup POST', 'POST', '/api/oauth2-redirect', { nobody: 303 }],
  ['platform /api/crons', 'GET', '/api/crons', { nobody: 403, admin: OPEN }],
  ['platform /api/crons/', 'POST', '/api/crons/pbvex:later', { nobody: 403, admin: 204 }],
  ['platform collections', 'GET', `${USERS}/nothing`, { nobody: 404 }],
  ['platform collections', 'POST', '/api/collections', { nobody: 404 }, {}],
  ['platform collections', 'GET', '/api/settings', { nobody: 404 }],
  ['protocol /call', 'POST', '/api/pbvex/call', { nobody: OPEN }, () => ({ name: nameOf('things.who'), args: {} })],
  ['protocol /call', 'POST', '/api/pbvex/call', { nobody: 404 }, () => ({ name: nameOf('things.add'), args: { a: 1, b: 2 } })],
  ['protocol /call', 'POST', '/api/pbvex/call', { nobody: 404 }, () => ({ name: nameOf('data.note'), args: { text: 'x' } })],
  ['protocol /call', 'POST', '/api/pbvex/call', { nobody: 404 }, () => ({ name: nameOf('things.page'), args: {} })],
  ['protocol /realtime', 'GET', () => `/api/pbvex/realtime?${query(nameOf('things.who'))}`, { nobody: OPEN }, undefined, accept],
  ['protocol /realtime', 'GET', () => `/api/pbvex/realtime?${query(nameOf('things.add'))}`, { nobody: 404 }, undefined, accept],
  ['protocol /realtime', 'POST', '/api/pbvex/realtime', { nobody: 404 }, () => subscription(nameOf('data.failing')), accept],
  ['protocol /realtime/session', 'POST', '/api/pbvex/realtime/session', { nobody: OPEN }, undefined, accept],
  ['protocol /realtime/session/subscriptions', 'POST', '/api/pbvex/realtime/session/subscriptions', { nobody: 404 }, { session: '0'.repeat(64) }],
  ['protocol /realtime/session/subscriptions', 'POST', '/api/pbvex/realtime/session/subscriptions', { nobody: 403, owner: 204 }, (t, w) => ({ session: w.live.session }), undefined, 'ann'],
  ['protocol http action', 'GET', '/api/pbvex/page', { nobody: OPEN }],
  ['protocol http action', 'GET', '/api/pbvex/nothing', { nobody: 404 }],
  ['deployments POST  ', 'POST', '/api/pbvex/deployments', deployers, {}],
  ['deployments GET  ', 'GET', '/api/pbvex/deployments', deployers],
  ['deployments POST id activate', 'POST', '/api/pbvex/deployments/nope/activate', deployers, { atomic: true }],
  ['deployments POST id rollback', 'POST', '/api/pbvex/deployments/nope/rollback', deployers],
  ['protocol jobs', 'GET', '/api/pbvex/jobs', adminsOnly],
  ['protocol jobs', 'GET', '/api/pbvex/jobs/nope', adminsOnly],
  ['jobs cancel', 'POST', '/api/pbvex/jobs/nope/cancel', adminsOnly],
  ['jobs retry', 'POST', '/api/pbvex/jobs/nope/retry', adminsOnly],
  ...[['GET overview 1', 'overview'], ['GET deployments 1', 'deployments'], ['GET deployments 2', 'deployments/x'], ['GET tables 1', 'tables'], ['POST documents 1', 'documents', {}], ['GET documents 2', 'documents/x'], ['PATCH documents 2', 'documents/x', {}],
    ['POST documents 2 id == query', 'documents/query', {}], ['POST documents 2 id == delete', 'documents/delete', {}], ['GET functions 1', 'functions'], ['POST functions 2 id == run', 'functions/run', () => ({ name: nameOf('things.add'), args: { a: 1, b: 2 } })],
    ['POST functions 2 id == run', 'functions/run', (t) => ({ name: nameOf('things.who'), args: {}, as: { group: 'users', id: t.id } })], ['GET logs 1', 'logs'], ['GET runs 1', 'runs'], ['GET crons 1', 'crons'], ['POST crons 2 id == on || id == off', 'crons/on'], ['POST crons 3 verb == run', 'crons/later/run'],
    ['GET files 1', 'files'], ['POST files 2 id == upload', 'files/upload'], ['POST files 3 verb == link', (t, w) => `files/${w.file}/link`], ['DELETE files 2', 'files/x'], ['GET groups 1', 'groups'], ['PATCH groups 2', 'groups/users', { settings: { signUp: 'open' } }],
    ['GET accounts 1', 'accounts?group=_superusers'], ['POST accounts 4 parts5 == sign-out', (t) => `accounts/users/${t.id}/sign-out`], ['GET settings 1', 'settings']]
    .map(([code, path, body]) => [`admin_api ${code}`, code.split(' ')[0], typeof path === 'string' ? `/api/pbvex/admin/${path}` : (t, w) => `/api/pbvex/admin/${path(t, w)}`, adminsOnly, body]),
  ['storage upload', 'POST', async (t, w) => new URL((await w.s.call('things.uploadUrl', {}, t.token)).json.result, w.s.url).pathname, { nobody: OPEN }, () => Buffer.from('some text'), { 'content-type': 'text/plain' }],
  ['storage upload', 'POST', `${FILES}/upload/${'0'.repeat(64)}`, { nobody: 401 }, () => Buffer.from('some text'), { 'content-type': 'text/plain' }],
  ['storage public', 'GET', (t, w) => w.links.public, { nobody: OPEN }],
  ['storage public', 'GET', `${FILES}/public/${'0'.repeat(64)}/blob.bin`, { nobody: 404 }],
  ['storage file', 'GET', (t, w) => w.links.capability, { nobody: OPEN }],
  ['storage file', 'GET', (t, w) => w.links.identity, { nobody: 403, owner: OPEN }, undefined, undefined, 'ann'],
  ['storage file', 'GET', (t, w) => `${FILES}/${w.file}`, { nobody: 403 }],
  ['storage file', 'GET', (t, w) => w.links.capability.replace(w.file, w.file2), { nobody: 403 }],
  ['storage file', 'DELETE', (t, w) => w.links.capability, { nobody: 404 }],
  ['respond /_/', 'GET', '/_/', { nobody: OPEN }],
  ['respond /_', 'GET', '/_', { nobody: 308 }],
  ['respond pages', 'GET', '/hello.txt', { nobody: OPEN }],
  ['respond pages', 'POST', '/hello.txt', { nobody: 404 }, {}],
];

async function table() {
  const mail = await fakeMail();
  const s = await serve({ flags: ['--admin-ui', '--trustedProxies', '127.0.0.1'], env: { ...mail.env, PBVEX_DEV_DEPLOY_TOKEN: DEPLOY_TOKEN }, prepare: (data, dir, url) => { mkdirSync(join(dir, 'public')); writeFileSync(join(dir, 'public', 'hello.txt'), 'hello'); addGroup('pbc_staff00001', 'staff')(data, dir, url); } });
  const [ann, bob, mia, gone] = [await s.account(), await s.account(), await s.account({}, 'staff'), await s.account()];
  const reset = await mail.token(() => s.ask('POST', `${USERS}/request-password-reset`, { email: ann.email }), ann.email);
  const verify = await mail.token(() => s.ask('POST', `${USERS}/request-verification`, { email: ann.email }), ann.email);
  const to = newEmail(); const change = await mail.token(() => s.ask('POST', `${USERS}/request-email-change`, { newEmail: to }, ann.token), to);
  same('messages have tokens', [reset, verify, change].map((t) => t.split('.').length), [3, 3, 3]);
  await s.ask('DELETE', `${USERS}/records/${gone.id}`, undefined, gone.token);
  const upload = async () => (await s.ask('POST', new URL((await s.call('things.uploadUrl', {}, ann.token)).json.result, s.url).pathname, Buffer.from('some text'), undefined, { 'content-type': 'text/plain' })).json.storageId;
  const w = { s, mia, rootId: (await s.ask('GET', `${ADMINS}/records`, undefined, s.root)).json.items[0].id, admins: [], links: {}, file: await upload(), file2: await upload() };
  for (const mode of ['public', 'capability', 'identity']) { const u = new URL((await s.call('things.fileUrl', { id: w.file, mode }, ann.token)).json.result, s.url); w.links[mode] = u.pathname + u.search; }
  for (let i = 0; i < 12; i++) w.admins.push((await s.ask('POST', `${ADMINS}/records`, person(), s.root)).json);
  w.live = await listen(s, null, ann.token);
  // Whoever holds these is nobody, whatever they are good for elsewhere.
  const nobodies = { nobody: undefined, junk: 'junk', 'a deleted account': gone.token, 'a reset token': reset, 'a verification token': verify, 'an email change token': change };
  const callers = { ...nobodies, owner: null, other: bob.token, member: mia.token, admin: s.root, deploy: DEPLOY_TOKEN };
  await Promise.all(Object.entries(callers).map(async ([who, token]) => {
    for (const [code, method, path, may, body, headers, owner] of TABLE) {
      const t = owner === 'ann' ? ann : await s.account(); const by = who === 'owner' ? t.token : token;
      const want = may[who in nobodies ? 'nobody' : who] ?? may.nobody;
      const at = typeof path === 'function' ? await path(t, w) : path; const sent = typeof body === 'function' ? body(t, w) : body;
      // From somewhere else each time, because one address can't ask for many emails.
      const r = await s.ask(method, at, sent, by, { 'x-forwarded-for': `10.9.${checks >> 8}.${checks & 255}`, ...headers });
      const what = `${method} ${at.replace(/\?.*/, '')} (${code}) as ${who}`;
      if (want === IN) ok(what, r.status !== 401 && r.status !== 403 && r.status < 500, [r.status, r.text]); else { checks++; if (r.status !== want) fail(what, `got ${r.status} ${r.text.slice(0, 200)}\n  want ${want}`); }
    }
  }));
  w.live.close(); await s.stop(); mail.close();
}

// --- the routes in the code ---

/** Lists what the code tells routes apart by, as the first column of the table names it. */
function routesInCode() {
  const dir = new URL('../../server/src/', import.meta.url); if (!existsSync(dir)) return null;
  const text = Object.fromEntries(['api', 'admin', 'accounts'].map((f) => [f, readFileSync(new URL(`${f}.blood`, dir), 'utf8')]));
  const body = (file, name) => { const from = text[file].search(new RegExp(`^(pub |priv )?fn ${name}\\(`, 'm')); const to = text[file].indexOf('\n}', from); if (from < 0 || to < 0) throw new Error(`${file}.blood has no function ${name}`); return text[file].slice(from, to); };
  const arms = (t) => [...t.matchAll(/^\s+((?:"[^"]*"(?: \| )?)+)(?: if (.*?))? =>/gm)].flatMap((m) => [...m[1].matchAll(/"([^"]*)"/g)].map((x) => x[1] + (m[2] ? ` ${m[2].replace('part_of(parts, 5)', 'parts5').replaceAll('"', '')}` : '')));
  // Whatever the path or the method is compared with.
  const compared = (t) => [...new Set([...t.matchAll(/(?:a\.path|a\.method|r\.method|rest|action|first|verb|id|part|parts\[\d\]) ?(?:==|!=|\.starts_with\()\s?"([^"]*)"/g)].map((m) => m[1]))].filter((x) => x);
  const admin = body('api', 'admin'); const start = admin.indexOf('if part == "deployments"');
  return {
    respond: compared(body('api', 'respond')), platform: compared(body('api', 'platform')), crons: compared(body('api', 'crons')), popup_stream: compared(body('api', 'popup_stream')), finish_popup: compared(body('api', 'finish_popup')), start_popup: compared(body('api', 'start_popup')),
    protocol: [...compared(body('api', 'protocol')), ...arms(body('api', 'protocol'))], subscribe: compared(body('api', 'subscribe')), admin: compared(admin), deployments: arms(admin.slice(start)), jobs: [...compared(body('api', 'jobs')), ...arms(body('api', 'jobs'))],
    storage: compared(body('api', 'storage')), admin_api: arms(body('admin', 'admin_api')), action: arms(body('accounts', 'account_request')), records: [...compared(body('accounts', 'account_records')), ...arms(body('accounts', 'account_records'))],
  };
}

/** Words in the code that aren't routes of their own, because rows of the table go through them anyway. */
const KNOWN = {
  respond: ['$API/', '$API/admin/', '/api', '/api/', '/_', '/_/', 'GET', 'HEAD'], platform: ['OPTIONS', 'GET', 'HEAD', 'POST', '/api/health', '/api/realtime', '/api/oauth2-start', '/api/oauth2-redirect', 'DELETE', 'PATCH', 'confirm-', '/api/crons', '/api/crons/', 'collections', 'records', 'auth-methods', 'impersonate'],
  crons: ['GET', 'POST'], popup_stream: ['GET', 'POST'], finish_popup: ['POST'], start_popup: ['POST'], protocol: ['$files/', 'OPTIONS', '/call', '/realtime', '/realtime/session', '/realtime/session/subscriptions', 'POST', 'call', 'realtime', 'deployments', 'jobs', 'admin'],
  subscribe: ['GET', 'POST'], admin: ['deployments', 'admin', 'jobs'], jobs: ['GET', 'POST', 'cancel', 'retry'], storage: ['GET', 'HEAD', 'upload', 'POST', 'public', 'blob.bin'], records: ['POST', 'GET', 'DELETE', 'PATCH'],
};

async function routes() {
  const found = routesInCode(); if (!found) { console.log('routes: the code isn\'t here, so nobody checked that the table is complete'); return; }
  const rows = new Set(TABLE.map(([code]) => code));
  for (const [where, words] of Object.entries(found)) {
    ok(`routes are found in ${where}`, words.length > 0, words);
    for (const word of words) ok(`the table says who may use "${word}" of ${where}`, rows.has(`${where} ${word}`) || KNOWN[where]?.includes(word), 'no row in TABLE');
  }
  const [codeRows] = [['action', 'admin_api', 'deployments']];
  for (const code of rows) { const [where] = code.split(' '); if (codeRows.includes(where)) ok(`"${code}" is still in the code`, found[where].includes(code.slice(where.length + 1)), found[where]); }
}

// --- what a new server allows ---

async function fresh() {
  const s = await serve({ deploy: false });
  const groups = (await s.admin('GET', 'groups')).json?.groups?.map((g) => [g.name, g.settings?.signUp, g.settings?.password.enabled, g.settings?.otp.enabled, g.settings?.mfa.enabled, g.settings?.oauth2.enabled]);
  same('settings of a new server', groups, [['_superusers', 'closed', true, false, false, false], ['users', 'open', true, false, false, false]]);
  for (const group of ['_superusers', 'pbc_3142635823']) {
    const p = person(); same(`nobody makes themselves an administrator in ${group}`, [(await s.ask('POST', `/api/collections/${group}/records`, p)).status, (await s.signIn(p.email, PASSWORD, '_superusers')).status], [403, 400]);
  }
  same('no dashboard, no pages, no deploy token', [(await s.ask('GET', '/_/index.html')).status, (await s.ask('GET', '/')).status, (await s.ask('GET', '/api/pbvex/deployments', undefined, '')).status, (await s.ask('GET', '/api/pbvex/deployments', undefined, undefined, { authorization: 'Bearer ' })).status], [404, 404, 401, 401]);
  // Every server has secrets of its own.
  const secrets = process.env.ONE_SERVER ? [] : sql(s.data, s.database, 'SELECT options FROM pbvex_groups').flatMap((g) => Object.values(JSON.parse(g)).map((o) => o?.secret).filter(Boolean));
  ok('secrets are long and differ', process.env.ONE_SERVER || secrets.length === 8 && new Set(secrets).size === 8 && secrets.every((x) => x.length >= 40), secrets.length);
  // An administrator's token from one server means nothing to another.
  const two = await serve({ deploy: false }); same('a token of another server', (await two.ask('GET', '/api/pbvex/admin/overview', undefined, s.root)).status, 401);
  await Promise.all([s.stop(), two.stop()]);
}

// --- what accounts can say about themselves ---

async function fields() {
  const s = await serve();
  const read = async (id) => (await s.ask('GET', `${USERS}/records/${id}`, undefined, s.root)).json;
  const own = { verified: true, tokenKey: 'x'.repeat(50), token_key: 'x'.repeat(50), passwordHash: 'x', collectionId: 'pbc_3142635823', collectionName: '_superusers', grp: 'pbc_3142635823', group: '_superusers', admin: true, created: '2000-01-01 00:00:00.000Z', updated: '2000-01-01 00:00:00.000Z' };
  const p = person(); const made = await s.ask('POST', `${USERS}/records`, { ...p, ...own });
  const kept = (r) => [r.verified, r.collectionName, r.created?.startsWith('2000'), Object.keys(r).filter((k) => ['tokenKey', 'token_key', 'password', 'passwordHash', 'grp', 'group', 'admin'].includes(k))];
  same('sign-up can\'t set what isn\'t theirs', [made.status, kept(await read(made.json.id))], [200, [false, 'users', false, []]]);
  const token = (await s.signIn(p.email)).json.token;
  const patched = await s.ask('PATCH', `${USERS}/records/${made.json.id}`, { ...own, id: 'aaaaaaaaaaaaaaa', email: 'other@example.com' }, token); const after = await read(made.json.id);
  same('nor can a change', [patched.status, kept(after), after.email], [200, [false, 'users', false, []], p.email]);
  same('the session is the same', await s.who(token), made.json.id);
  same('a password needs the old one', [(await s.ask('PATCH', `${USERS}/records/${made.json.id}`, { password: 'password5678', passwordConfirm: 'password5678' }, token)).status, (await s.ask('PATCH', `${USERS}/records/${made.json.id}`, { password: 'password5678', passwordConfirm: 'password5678', oldPassword: 'wrong-one' }, token)).status], [400, 400]);
  // Apps keep the ids of accounts with what belongs to them, so whoever takes the id of a deleted account gets that too.
  const old = await s.account(); await s.ask('DELETE', `${USERS}/records/${old.id}`, undefined, old.token);
  const thief = person({ id: old.id }); const taken = await s.ask('POST', `${USERS}/records`, thief);
  same('nobody chooses their id', [taken.status, taken.json.data?.id?.code], [400, 'validation_invalid_primary_key']);
  same('administrators do', (await s.ask('POST', `${USERS}/records`, person({ id: 'abcdefghij12345' }), s.root)).json.id, 'abcdefghij12345');
  // What others see: nothing.
  const eve = await s.account(); const seen = await s.ask('GET', `${USERS}/records/${made.json.id}`, undefined, eve.token); ok('others see no email', seen.status === 404 && !seen.text.includes(p.email), seen.text);
  const twin = await s.ask('POST', `${USERS}/records`, { ...p }); ok('a taken email says nothing about its account', twin.status === 400 && !twin.text.includes(made.json.id), twin.text);
  const files = [made, patched, await s.signIn(p.email), await s.admin('GET', 'accounts?group=users'), await s.admin('GET', 'groups'), await s.admin('GET', 'settings'), await s.admin('GET', 'logs?limit=200')].map((r) => r.text).join('\n') + s.log;
  ok('no hashes or keys in answers and logs', !/\$2[aby]\$|tokenKey|token_key|"secret"/.test(files) && !files.includes(PASSWORD), files.match(/\$2[aby]\$|tokenKey|token_key|"secret"/)?.[0]);
  await s.stop();
}

// --- when tokens end ---

async function sessions() {
  const mail = await fakeMail(); const s = await serve({ env: mail.env, prepare: addGroup('pbc_staff00001', 'staff') });
  const reset = (who, group = 'users') => mail.token(() => s.ask('POST', `/api/collections/${group}/request-password-reset`, { email: who.email }), who.email);
  const confirm = (token, group = 'users', password = 'password5678') => s.ask('POST', `/api/collections/${group}/confirm-password-reset`, { token, password, passwordConfirm: password });
  const change = async (who) => { const to = newEmail(); return [to, await mail.token(() => s.ask('POST', `${USERS}/request-email-change`, { newEmail: to }, who.token), to)]; };
  const ends = {
    'a new password': (a) => s.ask('PATCH', `${USERS}/records/${a.id}`, { password: 'password5678', passwordConfirm: 'password5678', oldPassword: PASSWORD }, a.token),
    'a reset': (a, token) => confirm(token),
    'a new email': async (a) => { const [, token] = await change(a); return s.ask('POST', `${USERS}/confirm-email-change`, { token, password: PASSWORD }); },
    'a new email from an administrator': (a) => s.ask('PATCH', `${USERS}/records/${a.id}`, { email: newEmail() }, s.root),
    'a new password from an administrator': (a) => s.ask('PATCH', `${USERS}/records/${a.id}`, { password: 'password5678', passwordConfirm: 'password5678' }, s.root),
    'a sign-out': (a) => s.admin('POST', `accounts/users/${a.id}/sign-out`),
    'deleting the account': (a) => s.ask('DELETE', `${USERS}/records/${a.id}`, undefined, a.token),
  };
  await Promise.all(Object.entries(ends).map(async ([what, end]) => {
    const a = await s.account(); const live = await listen(s, 'things.who', a.token); const single = `/api/pbvex/realtime?${query(nameOf('things.who'))}`;
    same(`the session works before ${what}`, [await s.who(a.token), await live.until((v) => v?.subject === a.id), (await s.ask('GET', single, undefined, a.token, accept)).status], [a.id, true, 200]);
    const old = await reset(a); const [, moving] = await change(a); live.seen.length = 0;
    const r = await end(a, old); ok(`${what} works`, r.status < 300, [r.status, r.text]);
    same(`the token ends with ${what}`, await s.who(a.token), null);
    same(`so do the tokens of messages with ${what}`, [(await confirm(old, 'users', 'password9999')).status, (await s.ask('POST', `${USERS}/confirm-email-change`, { token: moving, password: PASSWORD })).status], [400, 400]);
    // An open stream goes on as nobody as soon as there is anything to tell.
    await s.poke();
    ok(`an open stream isn't theirs after ${what}`, await live.until((v) => v === null), live.seen);
    live.close();
  }));
  // One kind of token isn't good for another, and none for another group.
  const [a, mia] = [await s.account(), await s.account({}, 'staff')]; const [, moving] = await change(a);
  const tokens = { auth: a.token, reset: await reset(a), verify: await mail.token(() => s.ask('POST', `${USERS}/request-verification`, { email: a.email }), a.email), change: moving };
  for (const [kind, token] of Object.entries(tokens)) for (const [use, action] of Object.entries({ reset: 'confirm-password-reset', verify: 'confirm-verification', change: 'confirm-email-change' })) {
    if (kind !== use) same(`${kind} token used to ${use}`, (await s.ask('POST', `${USERS}/${action}`, { token, password: PASSWORD, passwordConfirm: PASSWORD })).status, 400);
    if (kind === use) same(`${kind} token in another group`, (await s.ask('POST', `/api/collections/staff/${action}`, { token, password: PASSWORD, passwordConfirm: PASSWORD })).status, 400);
  }
  same('nothing changed', [await s.who(a.token), (await s.signIn(a.email)).json.record.verified, await s.who(mia.token)], [a.id, false, mia.id]);
  // Tokens that were tampered with.
  const [head, claims, mac] = a.token.split('.'); const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); const c = JSON.parse(Buffer.from(claims, 'base64url'));
  const forged = { 'no algorithm': `${enc({ alg: 'none', typ: 'JWT' })}.${claims}.`, 'no signature': `${head}.${claims}.`, 'another account': `${head}.${enc({ ...c, id: mia.id })}.${mac}`, 'another group': `${head}.${enc({ ...c, collectionId: 'pbc_3142635823' })}.${mac}`, 'a longer life': `${head}.${enc({ ...c, exp: c.exp + 1e6 })}.${mac}` };
  for (const [what, token] of Object.entries(forged)) same(`a token with ${what}`, await s.who(token), null);
  // An impersonation can't be prolonged.
  const as = (await s.ask('POST', `${USERS}/impersonate/${a.id}`, { duration: 2 }, s.root)).json.token; const again = (await s.ask('POST', `${USERS}/auth-refresh`, {}, as)).json.token;
  same('an impersonation stays as long as it was', [await s.who(as), again], [a.id, as]); await sleep(2100); same('and ends', await s.who(as), null);
  await s.stop(); mail.close();
}

/** What is under way when an account changes must not bring back what was there before. */
async function races() {
  const s = await serve(); const lost = { password: 0, deleted: 0, reset: 0, 'sign-out': 0, fields: 0, administrators: 0 }; const url = (x) => `${USERS}/records/${x.id}`;
  const mine = { password: 'attacker1234', passwordConfirm: 'attacker1234', oldPassword: PASSWORD }; const recovered = { password: 'recovered1234', passwordConfirm: 'recovered1234' };
  for (let i = 0; i < 6; i++) {
    const [a, b, c] = [await s.account(), await s.account(), await s.account()];
    const taking = [a, b, c].map((x) => s.ask('PATCH', url(x), mine, x.token)); await sleep(15 + i * 10);
    const told = await Promise.all([s.ask('PATCH', url(a), recovered, s.root), s.ask('DELETE', url(b), undefined, s.root), s.admin('POST', `accounts/users/${c.id}/sign-out`)]); const [, , late] = await Promise.all(taking);
    // An answer that says it worked has to be true.
    if (told[0].status !== 200 || (await s.signIn(a.email, 'recovered1234')).status !== 200) lost.password++;
    if (told[1].status !== 204 || (await s.ask('GET', url(b), undefined, s.root)).status !== 404) lost.deleted++;
    if (told[2].status !== 204 || await s.who(c.token) !== null || (late.status === 200) !== ((await s.signIn(c.email, 'attacker1234')).status === 200)) lost['sign-out']++;
  }
  // Changes of something else that never stop don't get in the way either, nor undo anything.
  await Promise.all(['password', 'reset', 'sign-out'].map(async (what) => {
    const a = await s.account(); let over = false; const busy = [1, 2, 3, 4].map(async (n) => { while (!over) await s.ask('PATCH', url(a), { name: `n${n}` }, a.token); }); await sleep(50);
    const r = await (what === 'sign-out' ? s.admin('POST', `accounts/users/${a.id}/sign-out`) : s.ask('PATCH', url(a), recovered, s.root)); await sleep(50); over = true; await Promise.all(busy);
    if (r.status >= 300 || await s.who(a.token) !== null || (what !== 'sign-out' && (await s.signIn(a.email, 'recovered1234')).status !== 200)) lost[what]++;
  }));
  for (let i = 0; i < 20; i++) {
    const a = await s.account(); const all = await Promise.all([s.ask('PATCH', url(a), { name: 'Ann' }, a.token), s.ask('PATCH', url(a), { avatar: 'a.png' }, a.token), s.ask('PATCH', url(a), { emailVisibility: true }, a.token), s.ask('PATCH', url(a), { verified: true }, s.root)]);
    const now = (await s.ask('GET', url(a), undefined, s.root)).json; if (all.some((r) => r.status !== 200) || now.name !== 'Ann' || now.avatar !== 'a.png' || !now.emailVisibility || !now.verified) lost.fields++;
  }
  // Two administrators who delete each other leave one of them.
  for (let i = 0; i < 20 && !lost.administrators; i++) {
    const [a, b] = [await s.account({}, '_superusers'), await s.account({}, '_superusers')]; const all = (await s.ask('GET', `${ADMINS}/records`, undefined, a.token)).json.items;
    for (const x of all) if (x.id !== a.id && x.id !== b.id) await s.ask('DELETE', `${ADMINS}/records/${x.id}`, undefined, a.token);
    const known = s.root; s.root = b.token; // so that it asks the other server, if there are two
    const r = await Promise.all([s.ask('DELETE', `${ADMINS}/records/${b.id}`, undefined, a.token), s.ask('DELETE', `${ADMINS}/records/${a.id}`, undefined, b.token)]); s.root = known;
    if (r.filter((x) => x.status === 204).length !== 1) lost.administrators++; else s.root = r[0].status === 204 ? a.token : b.token;
  }
  same('nothing undoes a change', lost, { password: 0, deleted: 0, reset: 0, 'sign-out': 0, fields: 0, administrators: 0 });
  await s.stop();
}

// --- the second step ---

async function steps() {
  const mail = await fakeMail(); const site = await fakeSite(); const s = await serve({ env: mail.env });
  const [a, b] = [await s.account({ verified: true }), await s.account({ verified: true })];
  same('settings', (await s.settings({ otp: { enabled: true }, mfa: { enabled: true }, oauth2: { enabled: true, providers: [site.provider('oidc')] } })).status, 200);
  const code = async (who) => { const [digits, r] = await mail.code(() => s.ask('POST', `${USERS}/request-otp`, { email: who.email }), who.email); return { otpId: r.json.otpId, password: digits }; };
  const useCode = (c, mfaId) => s.ask('POST', `${USERS}/auth-with-otp`, { ...c, ...(mfaId ? { mfaId } : {}) });
  const half = async (r) => { const x = await r; ok('one step gives no token', x.status === 401 && x.json.mfaId && !x.json.token && !x.json.record, [x.status, x.text]); return x.json.mfaId; };
  const step = await half(s.signIn(a.email)); await half(useCode(await code(a))); await half(throughSite(s, 'oidc', { sub: '1', email: a.email, email_verified: true }));
  same('the same step twice', (await s.signIn(a.email, PASSWORD, 'users', { mfaId: step })).status, 400);
  same('the second step of somebody else', (await useCode(await code(b), step)).status, 400);
  same('a second step that doesn\'t exist', (await useCode(await code(a), 'nope')).status, 400);
  const done = await useCode(await code(a), step); same('both steps', [done.status, await s.who(done.json.token)], [200, a.id]);
  same('a first step works once', (await useCode(await code(a), step)).status, 400);
  // What changes the password doesn't sign in, and ends steps that are half done.
  const begun = await half(s.signIn(a.email)); const early = await code(a);
  const token = await mail.token(() => s.ask('POST', `${USERS}/request-password-reset`, { email: a.email }), a.email);
  const r = await s.ask('POST', `${USERS}/confirm-password-reset`, { token, password: 'password5678', passwordConfirm: 'password5678' }); same('a reset gives no token', [r.status, r.text], [204, '']);
  await half(s.signIn(a.email, 'password5678'));
  same('a first step from before the reset', (await useCode(await code(a), begun)).status, 400);
  same('a code from before the reset', (await useCode(early)).status, 400);
  // A code that went to an address is worthless once the account has left it.
  const mailed = await code(b); await s.ask('PATCH', `${USERS}/records/${b.id}`, { email: newEmail() }, s.root); same('a code to an address that was given up', (await useCode(mailed)).status, 400);
  await s.stop(); mail.close(); site.close();
}

// --- other sites ---

async function sites() {
  const mail = await fakeMail(); const site = await fakeSite(); const s = await serve({ env: mail.env });
  const on = await s.settings({ oauth2: { enabled: true, providers: [site.provider('oidc'), site.provider('microsoft', '/common/oauth2/v2.0'), { ...site.provider('discord', '/one'), name: 'discord' }] } }); same('settings', on.status, 200);
  same('for administrators too', (await s.settings({ oauth2: { enabled: true, providers: [site.provider('microsoft', '/common/oauth2/v2.0'), site.provider('oidc')] } }, '_superusers')).status, 200);
  const victim = await s.account({ verified: true });
  // Anybody can run a directory at Microsoft and write any address into `mail`.
  const forged = await throughSite(s, 'microsoft', { id: 'evil-1', displayName: 'Eve', mail: victim.email });
  ok('Microsoft\'s mail opens nobody\'s account', forged.status === 400 && !forged.json.token, [forged.status, forged.json.record?.id === victim.id]);
  const boss = await throughSite(s, 'microsoft', { id: 'evil-1', displayName: 'Eve', mail: 'root@example.com' }, undefined, '_superusers'); ok('nor an administrator\'s', boss.status === 400 && !boss.json.token, boss.status);
  const address = newEmail(); const fresh = await throughSite(s, 'microsoft', { id: 'real-1', displayName: 'Mia', mail: address }); same('but it can make an account, unverified', [fresh.status, fresh.json.record?.email, fresh.json.record?.verified], [200, address, false]);
  same('which opens again, and leaves other sessions alone', [(await throughSite(s, 'microsoft', { id: 'real-1', displayName: 'Mia', mail: address })).json.record?.id, await s.who(fresh.json.token)], [fresh.json.record?.id, fresh.json.record?.id]);
  same('an address that the site didn\'t check', (await throughSite(s, 'oidc', { sub: 'evil-2', email: victim.email, email_verified: false })).status, 400);
  same('or didn\'t speak of', (await throughSite(s, 'oidc', { sub: 'evil-2', email: victim.email })).status, 400);
  same('nor at Discord', [(await throughSite(s, 'discord', { id: 'evil-5', username: 'eve', email: victim.email, verified: false })).status, (await throughSite(s, 'discord', { id: 'evil-5', username: 'eve', email: victim.email })).status], [400, 400]);
  same('nor for administrators', (await throughSite(s, 'oidc', { sub: 'evil-2', email: 'root@example.com', email_verified: false }, undefined, '_superusers')).status, 400);
  same('nor with one that it checked', (await throughSite(s, 'oidc', { sub: 'evil-4', email: 'root@example.com', email_verified: true }, undefined, '_superusers')).status, 400);
  same('unless the administrator linked the site', [(await throughSite(s, 'oidc', { sub: 'boss', email: 'boss@elsewhere.example', email_verified: true }, s.root, '_superusers')).status, (await throughSite(s, 'oidc', { sub: 'boss', email: 'boss@elsewhere.example', email_verified: true }, undefined, '_superusers')).json.record?.email], [200, 'root@example.com']);
  same('nobody becomes an administrator through a site', (await throughSite(s, 'oidc', { sub: 'evil-3', email: 'evil@example.com', email_verified: true }, undefined, '_superusers')).status, 400);
  const linked = await throughSite(s, 'oidc', { sub: 'v', email: victim.email, email_verified: true }); same('one that it checked', [linked.status, linked.json.record?.id], [200, victim.id]);
  // Somebody signs up with the address of somebody else, and waits.
  const owner = newEmail(); const early = await s.ask('POST', `${USERS}/records`, { email: owner, password: PASSWORD, passwordConfirm: PASSWORD }); const waiting = (await s.signIn(owner)).json.token; const live = await listen(s, 'things.who', waiting);
  await throughSite(s, 'oidc', { sub: 'early', email: 'early@example.com', email_verified: true }, waiting);
  live.seen.length = 0; const arrived = await throughSite(s, 'oidc', { sub: 'owner', email: owner, email_verified: true }); same('the owner gets the account', [arrived.status, arrived.json.record?.id, arrived.json.record?.verified], [200, early.json.id, true]);
  same('and whoever waited has nothing', [(await s.signIn(owner)).status, await s.who(waiting), (await throughSite(s, 'oidc', { sub: 'early', email: 'early@example.com', email_verified: true })).json.record?.id === early.json.id], [400, null, false]);
  await s.poke(); ok('not even an open stream', await live.until((v) => v === null), live.seen); live.close();
  // The same with a login that waits, whichever way the owner of the address shows up.
  await s.settings({ otp: { enabled: true } });
  for (const way of ['reset', 'code']) {
    const email = newEmail(); const eve = { id: `eve-${way}`, displayName: 'Eve', mail: email }; const made = await throughSite(s, 'microsoft', eve); let r;
    if (way === 'reset') r = await s.ask('POST', `${USERS}/confirm-password-reset`, { token: await mail.token(() => s.ask('POST', `${USERS}/request-password-reset`, { email }), email), password: 'owner12345', passwordConfirm: 'owner12345' });
    else { const [digits, sent] = await mail.code(() => s.ask('POST', `${USERS}/request-otp`, { email }), email); r = await s.ask('POST', `${USERS}/auth-with-otp`, { otpId: sent.json.otpId, password: digits }); }
    const again = await throughSite(s, 'microsoft', eve); same(`a login that waited for a ${way}`, [r.status, await s.who(made.json.token), again.status, again.json.record?.id], [way === 'reset' ? 204 : 200, null, 400, undefined]);
  }
  // Somebody who had the password for a while links a site of their own. A reset ends that, and the owner's own site still works.
  const kept = await s.account({ verified: true }); const spy = { sub: 'spy', email: 'spy@example.com', email_verified: true }; const own = { sub: 'kept', email: kept.email, email_verified: true };
  same('two sites', [(await throughSite(s, 'oidc', spy, kept.token)).json.record?.id, (await throughSite(s, 'oidc', own)).json.record?.id, (await throughSite(s, 'oidc', spy)).json.record?.id], [kept.id, kept.id, kept.id]);
  const again = await s.ask('POST', `${USERS}/confirm-password-reset`, { token: await mail.token(() => s.ask('POST', `${USERS}/request-password-reset`, { email: kept.email }), kept.email), password: 'owner12345', passwordConfirm: 'owner12345' });
  same('a reset ends a site that somebody else linked', [again.status, (await throughSite(s, 'oidc', spy)).json.record?.id === kept.id, (await throughSite(s, 'oidc', own)).json.record?.id], [204, false, kept.id]);
  const forced = await throughSite(s, 'oidc', { sub: 'c', email: newEmail(), email_verified: true }, undefined, 'users', { createData: { verified: true, email: 'someone@example.com', id: 'aaaaaaaaaaaaaaa' } });
  ok('what is sent along proves no address', forced.status === 400 || (forced.json.record.verified === false && forced.json.record.id !== 'aaaaaaaaaaaaaaa'), forced.text);
  await s.stop(); mail.close(); site.close();
}

// --- groups from an old server ---

/** The part of an old server's database that an import needs. */
function oldServer(dir) {
  mkdirSync(join(dir, 'old')); const db = new DatabaseSync(join(dir, 'old', 'data.db')); const secret = () => randomBytes(32).toString('base64url');
  db.exec(`CREATE TABLE _collections (id TEXT, name TEXT, type TEXT, system INTEGER, fields TEXT, createRule TEXT, updateRule TEXT, deleteRule TEXT, options TEXT); CREATE TABLE _params (id TEXT, value TEXT);
    CREATE TABLE _pbvex_schemaState (id TEXT, activeDeploymentId TEXT, cursorKeyId INTEGER, cursorSecret TEXT, cursorPreviousSecret TEXT, idKeyId INTEGER, idSecret TEXT, legacyIdSecret TEXT); CREATE TABLE _pbvex_components (name TEXT, metadata TEXT);
    CREATE TABLE _pbvex_jobs (id TEXT, type TEXT, status TEXT, deploymentId TEXT, payload TEXT, result TEXT, metadata TEXT, error TEXT, scheduledAt TEXT, started TEXT, finished TEXT, attempts INTEGER)`);
  db.prepare('INSERT INTO _pbvex_schemaState VALUES (?, ?, 1, ?, ?, 1, ?, ?)').run('state0000000001', '', secret(), '', secret(), secret());
  const token = () => ({ secret: randomBytes(25).toString('hex'), duration: 3600 }); const base = ['email', 'emailVisibility', 'verified', 'password', 'tokenKey'].map((name) => ({ name, type: 'text' }));
  const group = (id, name, rules, fields = []) => {
    const options = { authRule: '', authToken: token(), passwordResetToken: token(), emailChangeToken: token(), verificationToken: token(), passwordAuth: { enabled: true, identityFields: ['email', ...fields.filter((f) => f.name === 'username').map((f) => f.name)] } };
    db.prepare("INSERT INTO _collections VALUES (?, ?, 'auth', 0, ?, ?, ?, ?, ?)").run(id, name, JSON.stringify([...base, ...fields]), rules.create ?? null, rules.update ?? null, rules.delete ?? null, JSON.stringify(options));
    db.exec(`CREATE TABLE "${name}" (id TEXT, email TEXT, emailVisibility INTEGER, verified INTEGER, password TEXT, tokenKey TEXT, created TEXT, updated TEXT${fields.map((f) => `, "${f.name}" TEXT`).join('')})`);
  };
  const mine = 'id = @request.auth.id';
  group('pbc_3142635823', '_superusers', {}); group('_pb_users_auth_', 'users', { create: '', update: mine, delete: mine }, [{ name: 'username', type: 'text' }, { name: 'role', type: 'text', hidden: true }]);
  group('pbc_staff00001', 'staff', { create: '' }, [{ name: 'role', type: 'text' }]); group('pbc_guest00001', 'guests', { create: '', update: `${mine} && @request.body.role:isset = false`, delete: null }, [{ name: 'role', type: 'text' }]);
  db.close(); return join(dir, 'old');
}

async function imported() {
  const s = await serve({ prepare: (data, dir, url) => {
    const first = url ? join(dir, 'first') : data; execFileSync(binary, ['import', oldServer(dir), '--dir', first], around());
    if (url) { execFileSync(binary, ['export', join(dir, 'all'), '--dir', first], around()); execFileSync(binary, ['restore', join(dir, 'all'), '--dir', data], around(url)); }
  } });
  const patch = (a, group, body, by = a.token) => s.ask('PATCH', `/api/collections/${group}/records/${a.id}`, body, by); const remove = (a, group, by = a.token) => s.ask('DELETE', `/api/collections/${group}/records/${a.id}`, undefined, by);
  const [ann, mia, gus] = [await s.account({ username: 'ann', role: 'member' }), await s.account({ role: 'member' }, 'staff'), await s.account({ role: 'member' }, 'guests')];
  same('a group whose accounts can\'t change themselves', [(await patch(mia, 'staff', { role: 'boss' })).status, (await remove(mia, 'staff')).status], [403, 403]);
  same('a group with a rule that this server can\'t check', [(await patch(gus, 'guests', { role: 'boss' })).status, (await remove(gus, 'guests')).status], [403, 403]);
  same('administrators can', [(await patch(mia, 'staff', { role: 'boss' }, s.root)).json?.role, (await remove(gus, 'guests', s.root)).status], ['boss', 204]);
  const own = await patch(ann, 'users', { username: 'anna', role: 'boss' }); same('a group whose accounts can', [own.status, own.json.username], [200, 'anna']);
  // Hidden fields are between administrators.
  const seen = [own, await s.ask('GET', `${USERS}/records/${ann.id}`, undefined, ann.token), await s.signIn(ann.email), await s.ask('POST', `${USERS}/auth-refresh`, {}, ann.token)]; same('hidden fields are hidden', seen.map((r) => [r.status, r.json.role ?? r.json.record?.role]), seen.map(() => [200, undefined]));
  same('and can\'t be changed', (await s.ask('GET', `${USERS}/records/${ann.id}`, undefined, s.root)).json.role, 'member');
  const sly = person({ username: 'sly', role: 'boss' }); const id = (await s.ask('POST', `${USERS}/records`, sly)).json.id; ok('nor be set at sign-up', id && !(await s.ask('GET', `${USERS}/records/${id}`, undefined, s.root)).json.role, id);
  // Names that people sign in with belong to one account.
  const bob = await s.account({ username: 'bob' }); same('a name to sign in with is taken', [(await patch(ann, 'users', { username: 'bob' })).status, (await s.ask('POST', `${USERS}/records`, person({ username: 'bob' }))).status, (await patch(ann, 'users', { username: bob.email })).status, (await s.signIn('bob')).json.record?.id], [400, 400, 400, bob.id]);
  same('keeping one\'s own name is fine', (await patch(bob, 'users', { username: 'bob' })).status, 200);
  await s.stop();
}

// --- files, functions and the network ---

async function files() {
  const s = await serve({ prepare: (data, dir) => { mkdirSync(join(dir, 'public')); writeFileSync(join(dir, 'public', 'index.html'), 'the page'); writeFileSync(join(dir, 'private.txt'), 'private'); } });
  const raw = (path) => new Promise((done, bad) => { const q = httpRequest({ host: '127.0.0.1', port: s.port, path, method: 'GET' }, (a) => { let t = ''; a.on('data', (b) => { t += b; }); a.on('end', () => done([a.statusCode, t])); }); q.on('error', bad); q.end(); });
  for (const path of ['/../private.txt', '/..%2fprivate.txt', '/%2e%2e/private.txt', '/x/../../private.txt', '/..%5cprivate.txt', '/%2e%2e%2fdata%2fpbvex.db', '//..//private.txt', '/....//private.txt', '/..%00/private.txt', '/%252e%252e/private.txt', '/../data/pbvex.db']) {
    const [status, text] = await raw(path).catch(() => [0, '']); ok(`${path} stays inside`, status !== 500 && !text.includes('private') && !text.startsWith('SQLite'), [status, text.slice(0, 60)]);
  }
  const ann = await s.account(); const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const upload = async (end, data, type, name) => s.ask('POST', new URL((await s.call(end, {}, ann.token)).json.result, s.url).pathname, data, undefined, { 'content-type': type, ...(name ? { 'x-upload-filename': name } : {}) });
  for (const name of ['../x', 'a/b', '..', 'a\\b']) same(`a file called ${name}`, (await upload('things.uploadUrl', Buffer.from('x'), 'text/plain', name)).status, 400);
  const photo = (await upload('things.photoUrl', png, 'image/png')).json.storageId; const link = async (mode, token) => { const u = new URL((await s.call('things.fileUrl', { id: photo, mode }, token)).json.result, s.url); return u.pathname + u.search; };
  const open = await link('capability'); same('a photo and its small version', [(await s.ask('GET', open)).status, (await s.ask('GET', `${open}&thumb=8x8`)).status], [200, 200]);
  for (const thumb of ['9999x9999', '../blob', '..%2Fblob', '8x8/../8x8', '8x8%2Fblob']) same(`a small version of ${thumb}`, (await s.ask('GET', `${open}&thumb=${thumb}`)).status, 404);
  const mine = await link('identity', ann.token); const u = new URL(mine, s.url);
  const twist = (change) => { const x = new URL(u); change(x.searchParams); return x.pathname + x.search; };
  const twisted = { 'a later end': (q) => q.set('exp', '9999999999'), 'no owner': (q) => q.set('sub', ''), 'a free link': (q) => { q.set('bnd', 'capability'); q.set('sub', ''); }, 'no signature': (q) => q.delete('sig'), 'no key': (q) => q.set('v', ''), 'an extra owner': (q) => q.append('sub', '') };
  for (const [what, change] of Object.entries(twisted)) for (const token of [undefined, ann.token]) same(`a link with ${what}`, (await s.ask('GET', twist(change), undefined, token)).status, 403);
  const page = (await upload('things.uploadUrl', Buffer.from('<!doctype html><script>alert(1)</script>'), 'text/html')).json.storageId; const p = new URL((await s.call('things.fileUrl', { id: page, mode: 'public' })).json.result, s.url); const r = await s.ask('GET', p.pathname);
  ok('an uploaded page can\'t run', r.headers.get('content-disposition')?.startsWith('attachment') && r.headers.get('content-security-policy')?.includes('sandbox') && r.headers.get('x-content-type-options') === 'nosniff', Object.fromEntries(r.headers));
  for (const [name, text] of [['.env', 'SECRET=1'], ['.git/config', 'SECRET=1'], ['sub/.htpasswd', 'SECRET=1'], ['sub/.well-known/x', 'SECRET=1'], ['.well-known/security.txt', 'hello']]) { mkdirSync(join(s.dir, 'public', name, '..'), { recursive: true }); writeFileSync(join(s.dir, 'public', name), text); }
  same('hidden files', await Promise.all(['/.env', '/%2eenv', '/.git/config', '/./.env', '//.env', '/sub/.htpasswd', '/sub/.well-known/x', '/.well-known/security.txt'].map(async (p) => { const r = await s.ask('GET', p); return r.status === 200 && r.text !== 'the page' ? r.text : 'no'; })), ['no', 'no', 'no', 'no', 'no', 'no', 'no', 'hello']);
  await s.stop();
}

async function functions() {
  const s = await serve({ env: { VERY_SECRET: 'canary-in-the-environment' } }); const ann = await s.account();
  const internal = artifact.manifest.functions.filter((f) => f.visibility === 'internal'); ok('there are internal functions', internal.length > 2, internal.length);
  for (const f of internal) {
    const live = await listen(s, null, ann.token); await live.add(f.name); await live.until((v) => v?.error);
    same(`${f.exportName} is internal`, [(await s.ask('POST', '/api/pbvex/call', { name: f.name, args: {} }, ann.token)).json.code, live.seen[0]?.code, (await s.ask('POST', `/api/pbvex/${f.name}`, {})).status], ['not_found', 'not_found', 404]); live.close();
  }
  for (const f of artifact.manifest.functions.filter((x) => x.type !== 'query' && x.visibility === 'public')) { const q = subscription(f.name); same(`${f.exportName} isn't live`, (await s.ask('GET', `/api/pbvex/realtime?id=${q.id}&path=${f.name}&args=%7B%7D`, undefined, undefined, accept)).status, 404); }
  same('nobody says who they are in a call', (await s.ask('POST', '/api/pbvex/call', { name: nameOf('things.who'), args: {}, as: { group: 'users', id: ann.id } })).status, 400);
  const as = await s.admin('POST', 'functions/run', { name: nameOf('things.who'), args: {}, as: { group: 'users', id: ann.id } }); same('administrators can', as.json.value?.subject, ann.id);
  // Cookies are never looked at, so other pages can't use somebody's session.
  same('no cookies', [(await s.ask('POST', '/api/pbvex/call', { name: nameOf('things.who'), args: {} }, undefined, { cookie: `token=${ann.token}; pb_auth=${ann.token}` })).json.result, (await s.ask('GET', `/api/pbvex/admin/overview?token=${s.root}`, undefined, undefined, { cookie: `pb_auth=${s.root}` })).status], [null, 401]);
  const cors = await s.ask('OPTIONS', '/api/pbvex/call', undefined, undefined, { origin: 'https://evil.example', 'access-control-request-method': 'POST' }); same('other origins get no credentials', [cors.headers.get('access-control-allow-origin'), cors.headers.get('access-control-allow-credentials'), (await s.signIn(ann.email)).headers.get('set-cookie')], ['*', null, null]);
  // Engines know nothing of the server's environment. Linux shows it.
  if (existsSync('/proc/self/environ')) {
    const engines = readdirSync('/proc').filter((p) => /^\d+$/.test(p)).filter((p) => { try { return readFileSync(`/proc/${p}/cmdline`, 'utf8').split('\0')[1] === 'engine' && readFileSync(`/proc/${p}/stat`, 'utf8') && family(p).includes(s.pid); } catch { return false; } });
    ok('engines have an empty environment', engines.length > 0 && engines.every((p) => readFileSync(`/proc/${p}/environ`, 'utf8') === ''), engines);
  }
  const help = execFileSync(binary, ['--help'], { env: { ...process.env, PBVEX_SMTP_PASSWORD: 'canary-in-the-environment' } }).toString(); ok('secrets are nowhere', ![help, s.log, (await s.admin('GET', 'settings')).text, (await s.admin('GET', 'logs?limit=200')).text].join('').includes('canary'), 'canary');
  await s.stop();
}
const family = (pid) => { const out = []; for (let p = Number(pid); p > 1 && out.length < 20;) { p = Number(readFileSync(`/proc/${p}/stat`, 'utf8').replace(/^.*\) /, '').split(' ')[1]); out.push(p); } return out; };

/** A policy service that allows everything. */
async function fakePolicy(dir) {
  const path = join(dir, 'policy.sock');
  const server = createHttpServer(async (q, a) => {
    let text = ''; for await (const c of q) text += c; const b = JSON.parse(text);
    const say = { '/v1/hello': { version: '1', capabilities: ['storage.reserve'] }, '/v1/events': { eventId: b.eventId } }[q.url] ?? { allowed: true, code: 'ok', policyVersion: '1', reservationId: 'r1' };
    const body = JSON.stringify(say); a.writeHead(200, { 'content-type': 'application/json', 'content-length': body.length, connection: 'close' }); a.end(body);
  });
  await new Promise((done) => server.listen(path, done)); return { path, close: () => { server.closeAllConnections(); server.close(); } };
}

async function network() {
  let hits = 0; const inside = createHttpServer((q, a) => { hits++; if (q.url === '/away') { a.writeHead(302, { location: '/secret' }); a.end(); } else a.end('{"inside":true}'); }); await new Promise((done) => inside.listen(0, '0.0.0.0', done)); const { port } = inside.address();
  // Headers that only a trusted proxy may set. Ten wrong passwords count for the connection, whatever the headers say.
  const s = await serve(); const ann = await s.account(); const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await s.ask('POST', `${USERS}/auth-with-password`, { identity: ann.email, password: 'wrong' }, undefined, { 'x-forwarded-for': `9.9.9.${i}`, 'x-real-ip': `9.9.8.${i}`, forwarded: `for=9.9.7.${i}`, 'cf-connecting-ip': `9.9.6.${i}` })).status);
  same('made up addresses don\'t give more tries', codes, [...Array(10).fill(400), 429]);
  const away = await s.call('things.act', { do: 'http', url: `http://127.0.0.1:${port}/away` }); same('redirects aren\'t followed', [away.json.result?.status, hits], [302, 1]);
  await s.stop();
  // Where an operator's policy applies, functions reach nothing on the server's own network.
  const dir = mkdtempSync(join(tmpdir(), 'pbvex-policy-')); const policy = await fakePolicy(dir); const site = await fakeSite();
  const h = await serve({ flags: ['--hostingEnabled', '--hostingSocket', policy.path] }); hits = 0;
  for (const host of ['127.0.0.1', 'localhost', '127.1', '2130706433', '0x7f000001', '0177.0.0.1', '0.0.0.0', '[::1]', '[::ffff:127.0.0.1]', '[::]', 'LOCALHOST', 'localhost.', '127.0.0.1.']) {
    const r = await h.call('things.act', { do: 'http', url: `http://${host}:${port}/` }); ok(`functions can't reach ${host}`, r.status === 200 && String(r.json.result).startsWith('threw'), r.text);
  }
  same('nothing got through', hits, 0);
  await h.stop(); policy.close(); site.close(); inside.closeAllConnections(); inside.close(); rmSync(dir, { recursive: true, force: true });
}

// --- the database ---

/** Addresses with a password are told to nobody, exports are for their owner only, and names in a deployment aren't SQL. */
async function database() {
  const dir = mkdtempSync(join(tmpdir(), 'pbvex-access-')); const secret = 'canary-in-the-address'; const port = await freePort();
  const run = (args, env) => { const r = spawnSync(binary, [...args, '--dir', join(dir, 'x')], { env: { ...process.env, PBVEX_DATABASE_URL: '', ...env }, encoding: 'utf8', timeout: 20000 }); return [r.status, r.stdout + r.stderr]; };
  const refused = [`postgres://me:${secret}@127.0.0.1:${port}/x`, `postgres://me:${secret}@127.0.0.1:nope/x`, `postgres://me:${secret}@/x?sslmode=${secret}`, `postgres://me:${secret}@127.0.0.1:${port}/x?${secret}=1`, `postgres://127.0.0.1:${port}/x?password=${secret}`, `postgres://me:${secret}%zz@127.0.0.1:${port}/x`, `mysql://me:${secret}@127.0.0.1/x`, secret,
    `libsql://me:${secret}@127.0.0.1:${port}`, `http://127.0.0.1:${port}?authToken=${secret}`, `http://127.0.0.1:${port}/${secret}?authToken=${secret}`, `http://127.0.0.1:${port}?authToken=${secret}%0a`];
  for (const url of refused) for (const [how, r] of [['environment', run(['migrate'], { PBVEX_DATABASE_URL: url })], ['flag', run(['migrate', '--databaseUrl', url], {})]]) ok(`an address in the ${how} is refused without its password: ${url}`, r[0] > 0 && !r[1].includes(secret), r);
  const token = run(['migrate'], { PBVEX_DATABASE_URL: `http://127.0.0.1:${port}`, PBVEX_DATABASE_TOKEN: secret }); ok('and a token', token[0] > 0 && !token[1].includes(secret), token);
  const bare = [run(['migrate'], { PBVEX_DATABASE_URL: `http://db.example:${port}`, PBVEX_DATABASE_TOKEN: secret }), run(['migrate'], { PBVEX_DATABASE_URL: `http://127.evil.example:${port}?authToken=${secret}` })]; ok('a token isn\'t sent without TLS', bare.every((r) => r[0] > 0 && r[1].includes('https://') && !r[1].includes(secret)), bare);
  ok('except to this machine', !token[1].includes('https://') && !run(['migrate'], { PBVEX_DATABASE_URL: `http://db.example:${port}` })[1].includes('could read the token'), token);
  ok('--help', !run(['--help'], { PBVEX_DATABASE_URL: refused[0], PBVEX_DATABASE_TOKEN: secret })[1].includes(secret));
  const s = await serve(); await s.account(); const before = process.umask(0); let mode; try { execFileSync(binary, ['export', join(dir, 'all'), '--dir', s.data], around(s.database)); mode = statSync(join(dir, 'all')).mode & 0o777; } finally { process.umask(before); }
  const lines = readFileSync(join(dir, 'all'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); same('an export is only for its owner', [mode, lines.some((l) => l.table === 'pbvex_accounts'), readFileSync(join(dir, 'all'), 'utf8').includes(PASSWORD)], [0o600, true, false]);
  // What a file says is data, whoever wrote it.
  const evil = (change) => { const all = structuredClone(lines); change(all); writeFileSync(join(dir, 'evil'), all.map((l) => JSON.stringify(l)).join('\n') + '\n'); const r = spawnSync(binary, ['restore', join(dir, 'evil'), '--dir', mkdtempSync(join(dir, 'to-'))], { ...around(), encoding: 'utf8' }); return r.status > 0; };
  const table = (all) => all.find((l) => l.table === 'pbvex_tables').row; const drop = 'x"; DROP TABLE pbvex_accounts; --';
  same('names in a file', [evil((all) => { table(all).name = `t_${drop}`; table(all).logical = drop; }), evil((all) => { all.find((l) => l.table === 'pbvex_accounts').table = 'pbvex_accounts" --'; }), evil((all) => { all[1].table = 'sqlite_master'; })], [true, true, true]);
  // A deploy token isn't an administrator's, so names must not carry statements either.
  const changed = (change) => { const a = structuredClone(artifact); change(a.manifest.schema.tables.find((t) => t.indexes?.length)); return s.ask('POST', '/api/pbvex/deployments', a, s.root); };
  const names = await Promise.all([changed((t) => { t.tableName = drop; }), changed((t) => { t.indexes[0].name = drop; }), changed((t) => { t.indexes[0].fields = [drop]; })]); ok('names in a deployment', names.every((r) => r.status >= 400 && r.status < 500), names.map((r) => [r.status, r.text]));
  const spoken = [(await s.admin('GET', 'overview')).text, (await s.admin('GET', 'settings')).text, (await s.admin('GET', 'logs?limit=200')).text, s.log].join('\n'); const password = s.database && new URL(s.database).password; if (password) ok('the password of the database', !spoken.includes(password), spoken);
  await s.stop(); rmSync(dir, { recursive: true, force: true });
}

// --- limits ---

/** One address can't take up what everybody shares. */
async function limits() {
  const s = await serve({ flags: ['--trustedProxies', '127.0.0.1'] }); const ann = await s.account(); const all = [];
  // Node closes a stream when nothing holds its response any more, and that would free a place.
  const held = [];
  const open = async (path, from, token) => { const stop = new AbortController(); all.push(stop); const r = await fetch(s.url + path, { method: path.endsWith('session') ? 'POST' : 'GET', headers: { ...accept, 'x-forwarded-for': from, ...(token ? { authorization: `Bearer ${token}` } : {}) }, signal: stop.signal }); if (r.status !== 200) await r.body.cancel(); else held.push(r); return r.status; };
  const many = async (n, ...a) => { const out = {}; for (const x of await Promise.all(Array.from({ length: n }, () => open(...a)))) out[x] = (out[x] ?? 0) + 1; return out; };
  const session = '/api/pbvex/realtime/session'; same('streams of one address', await many(110, session, '203.0.113.7'), { 200: 100, 429: 10 });
  same('others and whoever signed in go on', [await open(session, '203.0.113.8'), await open(session, '203.0.113.7', ann.token), await open(`/api/pbvex/realtime?${query(nameOf('things.who'))}`, '203.0.113.7')], [200, 200, 429]);
  same('sign-ins that wait', [await many(55, '/api/realtime', '203.0.113.7'), await open('/api/realtime', '203.0.113.8')], [{ 200: 50, 429: 5 }, 200]);
  for (const x of all) x.abort(); await sleep(300); same('closed ones don\'t count', await open(session, '203.0.113.7'), 200); all.at(-1).abort();
  // Guesses count together, whichever server they go to.
  const guess = (from, url) => fetch(`${url}${USERS}/auth-with-password`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': from }, body: JSON.stringify({ identity: ann.email, password: 'wrong' }) }).then((r) => r.status);
  const guesses = await Promise.all(Array.from({ length: 30 }, (_, i) => guess('203.0.113.9', i % 2 ? s.url : s.desk))); same('wrong passwords', [guesses.filter((x) => x === 400).length, guesses.filter((x) => x === 429).length], [10, 20]);
  same('from there not even the right one, but from elsewhere', [(await s.ask('POST', `${USERS}/auth-with-password`, { identity: ann.email, password: PASSWORD }, undefined, { 'x-forwarded-for': '203.0.113.9' })).status, (await s.signIn(ann.email)).status], [429, 200]);
  // Behind a proxy that nobody named, all clients look like one.
  const t = await serve({ deploy: false }); const there = await Promise.all(Array.from({ length: 105 }, async () => { const stop = new AbortController(); const r = await fetch(`${t.url}${session}`, { method: 'POST', headers: { ...accept, 'x-forwarded-for': '203.0.113.7' }, signal: stop.signal }); setTimeout(() => stop.abort(), 1500); return r.status; })); ok('a proxy isn\'t taken for one client', there.every((x) => x === 200), there);
  await Promise.all([s.stop(), t.stop()]);
}

/** A token that ends takes the identity of the streams that it opened with it. */
async function expiry() {
  const s = await serve(); const ann = await s.account();
  // Long enough that a slow machine has the stream and its query before the token ends.
  const ends = Date.now() + 12000; const short = await s.ask('POST', `${USERS}/impersonate/${ann.id}`, { duration: 12 }, s.root);
  const [brief, long] = [await listen(s, 'things.who', short.json.token), await listen(s, 'things.who', ann.token)];
  ok('a stream with a short token', await brief.until((v) => v?.subject === ann.id) && await long.until((v) => v?.subject === ann.id), [brief.seen, long.seen]);
  await sleep(ends - Date.now() + 1000); ok('is nobody\'s when it ends', await brief.until((v) => v === null), brief.seen); ok('unlike others', !long.seen.some((v) => v === null), long.seen);
  brief.close(); long.close(); await s.stop();
}

/** Names that people sign in with belong to one account, also when several ask at once. */
async function names() {
  const fields = [{ name: 'username', type: 'text' }, { name: 'name', type: 'text' }]; const change = (o) => { o.passwordAuth.identityFields = ['email', 'username']; };
  const s = await serve({ prepare: addGroup('pbc_staff00001', 'staff', change, fields) }); const at = '/api/collections/staff/records'; const wrong = [];
  for (let i = 0; i < 12; i++) {
    const made = await Promise.all([undefined, s.root, undefined, s.root].map((by) => s.ask('POST', at, person({ username: `ann${i}` }), by)));
    if (made.filter((r) => r.status === 200).length !== 1 || made.some((r) => r.status !== 200 && r.json?.data?.username?.code !== 'validation_not_unique')) wrong.push(made.map((r) => [r.status, r.text]));
  }
  const [a, b] = [await s.account({ username: 'one' }, 'staff'), await s.account({ username: 'two' }, 'staff')];
  for (let i = 0; i < 12; i++) {
    const r = await Promise.all([s.ask('PATCH', `${at}/${a.id}`, { username: `bob${i}` }, a.token), s.ask('PATCH', `${at}/${b.id}`, { username: `bob${i}` }, s.root)]); const now = (await s.ask('GET', at, undefined, s.root)).json.items.filter((x) => x.username === `bob${i}`).length;
    if (now !== 1 || r.filter((x) => x.status === 200).length !== 1) wrong.push([now, r.map((x) => x.text)]);
  }
  same('one name, one account', wrong, []);
  same('no name is no conflict', [(await s.ask('POST', at, person())).status, (await s.ask('POST', at, person())).status, (await s.ask('POST', `${USERS}/records`, person({ name: 'one' }))).status], [200, 200, 200]);
  await s.stop();
  const t = await serve({ prepare: (data, dir, url) => { addGroup('pbc_staff00001', 'staff', change, fields)(data, dir, url); for (const id of ['a', 'b']) sql(data, url, `INSERT INTO pbvex_accounts (grp, id, email, verified, visible, password, token_key, data, created, updated) VALUES ('pbc_staff00001', '${id.repeat(15)}', '${id}@example.com', 0, 0, '', '${id.repeat(30)}', '{"username":"same"}', '2026-01-01 00:00:00.000Z', '2026-01-01 00:00:00.000Z')`); } });
  ok('a server with shared names starts, and says so', t.alive() && t.log.includes('share a value'), t.log); await t.stop();
}

/** Nobody can have the server write to many people, or often to one, and the answers don't say who has an account. */
async function mails() {
  const mail = await fakeMail(); const s = await serve({ env: mail.env, flags: ['--trustedProxies', '127.0.0.1'], deploy: false }); await s.settings({ otp: { enabled: true } });
  const from = (address, action, body, token) => s.ask('POST', `${USERS}/${action}`, body, token, { 'x-forwarded-for': address });
  const people = await Promise.all(Array.from({ length: 40 }, () => s.account())); const count = (list) => list.reduce((o, r) => ({ ...o, [r.status]: (o[r.status] ?? 0) + 1 }), {});
  const flood = await Promise.all(people.map((p, i) => from('203.0.113.7', i % 2 ? 'request-verification' : 'request-password-reset', { email: p.email }))); same('many emails for one visitor', [count(flood), flood.find((r) => r.status === 429)?.headers.get('retry-after') > 0], [{ 204: 20, 429: 20 }, true]);
  const asked = await Promise.all(['request-verification', 'request-password-reset', 'request-otp'].flatMap((a) => [people[0].email, 'nobody@example.com'].map((email) => from('203.0.113.7', a, { email })))); same('whoever they are for', asked.map((r) => [r.status, r.json.message.replace(/\d+/, 'n')]), asked.map(() => [429, 'Too many emails were asked for. Try again in n minutes.']));
  const strangers = await Promise.all(Array.from({ length: 25 }, () => from('203.0.113.8', 'request-password-reset', { email: newEmail() }))); same('addresses without an account count too', count(strangers), { 204: 20, 429: 5 });
  same('administrators and others go on', [(await s.ask('POST', `${USERS}/request-verification`, { email: people[39].email }, s.root, { 'x-forwarded-for': '203.0.113.7' })).status, (await from('203.0.113.9', 'request-otp', { email: 'nobody@example.com' })).status], [204, 200]);
  // One person gets at most ten, from however many places they are asked for.
  const one = await s.account(); const all = await Promise.all(Array.from({ length: 9 }, (_, i) => from(`198.51.100.${i}`, 'request-otp', { email: one.email }))); all.push(await from('198.51.100.20', 'request-verification', { email: one.email }), await from('198.51.100.21', 'request-password-reset', { email: one.email }));
  // A busy machine sends slowly, and one too many could come last.
  for (let i = 0; i < 300 && mail.count(one.email) < 10; i++) await sleep(50);
  await sleep(1000); same('emails to one person', [count(all), mail.count(one.email)], [{ 200: 9, 204: 2 }, 10]);
  const eve = await s.account(); const changes = await Promise.all(Array.from({ length: 8 }, (_, i) => from(`192.0.2.${i}`, 'request-email-change', { newEmail: newEmail() }, eve.token))); same('new addresses of one account', count(changes), { 204: 5, 429: 3 });
  await s.stop(); mail.close();
}

/** Whether people can delete their own account is up to the administrators, who always can. */
async function leaving() {
  const s = await serve(); const [a, b, c] = [await s.account(), await s.account(), await s.account()]; const drop = (x, token) => s.ask('DELETE', `${USERS}/records/${x.id}`, undefined, token);
  same('at first people can', (await drop(a, a.token)).status, 204);
  same('set to no', [(await s.settings({ selfDelete: false })).json.settings?.selfDelete, (await drop(b, b.token)).status, await s.who(b.token), (await drop(b, c.token)).status], [false, 403, b.id, 404]);
  same('administrators still can', (await drop(b, s.root)).status, 204);
  // Functions can tell, also in a live query. An administrator's account is none of their business.
  const e = await s.account(); const ids = ['', 'pocketbase:_superusers:x', `pocketbase:nope:${e.id}`, 'x', '']; const there = async () => (await s.call('things.known', { ids })).json.result;
  const mine = (await s.call('things.who', {}, e.token)).json.result.tokenIdentifier; ids[0] = mine; same('the account exists', await there(), [true, false, false, false, false]);
  const live = await listen(s); await live.add(nameOf('things.known'), undefined, { ids: [mine] }); await sleep(300);
  ok('a live query sees it', live.seen.some((v) => v?.[0] === true), live.seen); same('it goes', (await drop(e, s.root)).status, 204); same('and is gone', (await there())[0], false); ok('for the live query too', await live.until((v) => v?.[0] === false), live.seen); live.close();
  same('and back', [(await s.settings({ selfDelete: true })).json.settings?.selfDelete, (await drop(c, c.token)).status], [true, 204]);
  same('users can\'t change it', (await s.ask('PATCH', '/api/pbvex/admin/groups/users', { settings: { selfDelete: true } }, (await s.account()).token)).status, 401);
  await s.stop();
}

/** Signing in through another site gives the result only to the browser that started it. */
async function popups() {
  const site = await fakeSite(); const s = await serve({ deploy: false }); const post = (path, form, headers = {}) => fetch(s.url + path, { method: 'POST', redirect: 'manual', headers, body: new URLSearchParams(form) });
  const provider = site.provider('oidc'); await s.settings({ oauth2: { enabled: true, providers: [provider] } }); const back = '/api/oauth2-redirect'; const own = { 'sec-fetch-site': 'same-origin' };
  /** Opens a stream as an app does, and names where the sign-in goes on. */
  const begin = async (url = (id) => `${provider.authURL}?client_id=app&state=${id}`) => {
    const stop = new AbortController(); const r = await fetch(`${s.url}/api/realtime`, { headers: { accept: 'text/event-stream' }, signal: stop.signal }); const p = { got: '', close: () => stop.abort() };
    (async () => { try { for await (const b of r.body) p.got += Buffer.from(b).toString(); } catch { /* closed */ } })();
    for (let i = 0; i < 100 && !p.id; i++) { p.id = /"clientId":"(\w+)"/.exec(p.got)?.[1]; await sleep(20); }
    p.ready = await s.ask('POST', '/api/realtime', { clientId: p.id, subscriptions: ['@oauth2'], ...(url ? { url: url(p.id) } : {}) });
    p.heard = async (code, ms = 400) => { for (let t = 0; t < ms; t += 20) { if (p.got.includes(code)) return true; await sleep(20); } return p.got.includes(code); };
    return p;
  };
  const key = (text) => /key: '(\w+)'/.exec(text)?.[1];
  // Somebody starts a sign-in and sends a link to it. The code of whoever follows it must not reach them.
  const eve = await begin(); same('the start page', [eve.ready.status, eve.ready.json?.start], [200, `/api/oauth2-start?state=${eve.id}`]);
  const link = await s.ask('GET', `${back}?state=${eve.id}&code=code-of-ann`); ok('a followed link gives nothing away', link.status === 200 && !(await eve.heard('code-of-ann')), eve.got);
  const mine = await post('/api/oauth2-start', { state: eve.id }, own); same('not after they went on themselves either', [mine.status, (await s.ask('GET', `${back}?state=${eve.id}&code=code-of-bob`)).status, await eve.heard('code-of-bob')], [303, 200, false]);
  same('nor with a wrong cookie', [(await s.ask('GET', `${back}?state=${eve.id}&code=code-of-cy`, undefined, undefined, { cookie: `pbvex_sign_in_${eve.id.slice(0, 12)}=x` })).status, await eve.heard('code-of-cy')], [200, false]);
  same('nor as a form', [(await post(back, { state: eve.id, code: 'code-of-di' })).status, await eve.heard('code-of-di')], [303, false]);
  const page = await s.ask('GET', eve.ready.json.start); ok('no page can frame or press the button', page.headers.get('x-frame-options') === 'DENY' && page.headers.get('cache-control') === 'no-store' && page.text.includes('<button>'), [...page.headers]);
  same('or send the form', [(await post('/api/oauth2-start', { state: eve.id }, { 'sec-fetch-site': 'cross-site' })).status, (await post('/api/oauth2-start', { state: eve.id }, { origin: 'http://evil.example' })).status, (await post('/api/oauth2-start', { state: eve.id })).status], [403, 403, 403]);
  // The browser that starts gets the result, once.
  const ann = await begin(); const on = await post('/api/oauth2-start', { state: ann.id }, own); const set = on.headers.get('set-cookie') ?? ''; const cookie = set.split(';')[0];
  ok('going on', on.status === 303 && on.headers.get('location') === `${provider.authURL}?client_id=app&state=${ann.id}` && /HttpOnly/.test(set) && /SameSite=Lax/.test(set) && set.includes(`Path=${back};`), [on.status, set]);
  ok('an https page gets a secure cookie', (await post('/api/oauth2-start', { state: (await begin()).id }, { ...own, origin: 'https://app.example' })).headers.get('set-cookie')?.includes('; Secure'));
  const form = await post(back, { state: ann.id, code: 'a b&c', user: 'x' }); same('a result as a form comes back as a link', [form.status, form.headers.get('location')], [303, `${back}?state=${ann.id}&code=a%20b%26c`]);
  const done = await s.ask('GET', form.headers.get('location'), undefined, undefined, { cookie: `x=y; ${cookie}` }); ok('and is handed over', done.text.includes('Auth completed') && await ann.heard('a b&c'), [done.text, ann.got]);
  same('once', [(await s.ask('GET', `${back}?state=${ann.id}&code=again`, undefined, undefined, { cookie })).text.includes('Failed'), await ann.heard('again')], [true, false]);
  // An app that opens the site itself names no address. Its window hands the result over with the key.
  const old = await begin(null); same('without an address', old.ready.status, 204); const held = await s.ask('GET', `${back}?state=${old.id}&code=code-of-old`); const k = key(held.text);
  same('the key', [(await post(back, { state: old.id, key: 'x' }, own)).status, (await post(back, { state: old.id, key: k }, { 'sec-fetch-site': 'cross-site' })).status, await old.heard('code-of-old', 100), (await post(back, { state: old.id, key: k }, own)).status, await old.heard('code-of-old')], [404, 404, false, 204, true]);
  // The server sends nobody anywhere else.
  for (const url of ['https://evil.example/auth?x=1', `${provider.authURL}.evil.example/?x`, 'javascript:alert(1)', `${provider.authURL}evil?x=1`]) { const p = await begin(() => url); same(`a start at ${url}`, [p.ready.status, (await s.ask('GET', `/api/oauth2-start?state=${p.id}`)).status], [400, 404]); p.close(); }
  same('odd ids', (await Promise.all(['', 'x', "'%3Cscript%3E", 'é'.repeat(20), `a${'é'.repeat(19)}b`].map((id) => s.ask('GET', `${back}?state=${encodeURIComponent(id)}&code=x`)))).map((r) => [r.status, r.text.includes('script>')]).filter(([a]) => a !== 200), []);
  for (const p of [eve, ann, old]) p.close(); await s.stop(); site.close();
}

/** The link that confirms an address, for somebody whose address another person signed up with. */
async function confirming() {
  const mail = await fakeMail(); const s = await serve({ env: mail.env, flags: ['--trustedProxies', '127.0.0.1'], deploy: false }); const a = await s.account(); const b = await s.account(); const c = await s.account();
  const link = (x) => mail.token(() => s.ask('POST', `${USERS}/request-verification`, { email: x.email }), x.email); const verified = async (x) => (await s.ask('GET', `${USERS}/records/${x.id}`, undefined, s.root)).json.verified;
  const send = (token, more, from = '203.0.113.7') => s.ask('POST', `${USERS}/confirm-verification`, { token, ...more }, undefined, { 'x-forwarded-for': from }); const token = await link(a);
  const odd = await Promise.all([{ password: 'wrong' }, { password: '' }, { password: null }, { password: 7 }, { password: [PASSWORD] }].map((x) => send(token, x)));
  same('a password that is sent has to be right', [odd.map((r) => [r.status, Object.keys(r.json.data)[0]]), await verified(a)], [odd.map(() => [400, 'password']), false]);
  same('a wrong one doesn\'t use up the link', [(await send(token, { password: PASSWORD })).status, await verified(a), (await send(token, { password: 'wrong' })).status], [204, true, 400]);
  same('without one the link is enough', [(await send(await link(b), {})).status, await verified(b)], [204, true]);
  const third = await link(c); const guesses = []; for (let i = 0; i < 12; i++) guesses.push((await send(third, { password: `wrong${i}` })).status);
  same('guesses are counted', [guesses, (await send(third, { password: PASSWORD })).status, await verified(c), (await send(third, { password: PASSWORD }, '203.0.113.8')).status], [[...Array(10).fill(400), 429, 429], 429, false, 204]);
  await s.stop(); mail.close();
}

const parts = { confirming, popups, leaving, mails, names, expiry, limits, database, routes, table, fresh, fields, sessions, races, steps, sites, imported, files, functions, network };
await Promise.all(Object.entries(parts).filter(([k]) => !wanted.length || wanted.includes(k)).map(async ([k, f]) => { const start = Date.now(); try { await f(); } catch (e) { fail(k, e.stack); } console.log(`${k}: ${((Date.now() - start) / 1000).toFixed(1)} s`); }));
await Promise.all([...running].map((s) => { if (!s.alive()) fail('a server ended by itself', s.log.slice(-1500)); return s.stop(); }));
console.log(failures.length ? `${failures.length} of ${checks} checks failed` : `ok: ${checks} checks`);
process.exit(failures.length ? 1 : 0);
