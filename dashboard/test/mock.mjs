// A stand-in for the server, for looking at the dashboard and for its tests. Keeps everything in memory.
// node test/mock.mjs [--port N] [--empty] [--old]
//   --empty: no deployment, documents, files or users.   --old: a server without the newer admin requests.
// Sign in as admin@example.com with "password123".
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const BUILD = fileURLToPath(new URL('../build/', import.meta.url));
const V1 = '/api/pbvex';
const b64url = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const raw = () => randomBytes(12).toString('hex').slice(0, 15);
const integer = (n) => { const b = Buffer.alloc(8); b.writeBigInt64LE(BigInt(n)); return { $integer: b.toString('base64') }; };
const isInteger = (v) => typeof v?.$integer === 'string';
const s = { type: 'string' }, n = { type: 'number' }, bool = { type: 'boolean' };
const opt = (validator) => ({ type: 'optional', validator });
const dflt = (validator, defaultValue) => ({ type: 'defaulted', validator, defaultValue });
const id = (tableName) => ({ type: 'id', tableName });
const lit = (...v) => ({ type: 'union', validators: v.map((value) => ({ type: 'literal', value })) });
const obj = (shape) => ({ type: 'object', shape });

export function start({ port = 0, empty = false, old = false } = {}) {
  const began = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const newId = (component, table) => `pbv2.1.${b64url({ v: 2, k: 1, n: component || 'root', t: table, r: raw() })}.${randomBytes(32).toString('base64url')}`;

  const tables = empty ? [] : [
    { component: '', name: 'comments', fields: { task: id('tasks'), author: s, body: s, edited: dflt(bool, false) }, indexes: [{ name: 'by_task', fields: ['task'] }] },
    { component: '', name: 'projects', fields: { name: s, color: opt(s), archived: dflt(bool, false), budget: opt({ type: 'int64' }) } },
    { component: '', name: 'tasks', fields: { text: s, done: dflt(bool, false), project: opt(id('projects')), status: lit('todo', 'doing', 'done'), points: opt({ type: 'union', validators: [n, { type: 'null' }] }), tags: opt({ type: 'array', item: s }), meta: opt(obj({ source: s, size: opt(n) })), digest: opt({ type: 'bytes' }) }, indexes: [{ name: 'by_done', fields: ['done'] }, { name: 'by_project_points', fields: ['project', 'points'] }] },
    { component: 'counter', name: 'counts', fields: { key: s, value: n }, indexes: [{ name: 'by_key', fields: ['key'] }] },
  ];
  const docs = new Map(tables.map((t) => [`${t.component}/${t.name}`, []]));
  const put = (component, table, d, at) => { const x = { _id: newId(component, table), _creationTime: at, ...d }; docs.get(`${component}/${table}`).push(x); return x; };
  if (!empty) {
    const projects = ['Website', 'Mobile app', 'Office move'].map((name, i) => put('', 'projects', { name, archived: i === 2, budget: integer(9007199254740993n * BigInt(i + 1)), ...(i ? {} : { color: '#234e96' }) }, began - 9e8 + i));
    const words = ['Write the release notes', 'Ask about the invoice', 'Fix the sign-in form on small screens', 'Order chairs', 'Compare image formats', 'Call the electrician', 'Draw the new icon', 'Read the survey answers'];
    for (let i = 0; i < 137; i++) {
      const status = ['todo', 'doing', 'done'][i % 3];
      const t = put('', 'tasks', { text: `${words[i % 8]}${i > 7 ? ` (${i})` : ''}`, done: status === 'done', status, ...(i % 4 ? { project: projects[i % 3]._id } : {}), ...(i % 5 ? { points: i % 7 ? i % 13 : null } : {}), ...(i % 6 ? {} : { tags: ['later', 'phone'] }), ...(i % 9 ? {} : { meta: { source: 'import', size: i }, digest: { $bytes: randomBytes(20).toString('base64') } }) }, began - (137 - i) * 3.1e6);
      if (i % 4 === 0) put('', 'comments', { task: t._id, author: 'Ada', body: i === 8 ? `${'A long comment that goes on. '.repeat(20)}` : 'Looks good.', edited: false }, began - (137 - i) * 3e6);
    }
    put('counter', 'counts', { key: 'visits', value: 1204 }, began - 1e8);
  }

  const fn = (module, name, type, args, returns, more = {}) => ({ name: `${module.replace(/\.ts$/, '').replaceAll('/', '_')}_${name}_${createHash('sha1').update(module + name).digest('hex').slice(0, 6)}`, component: '', module, export: name, type, visibility: 'public', args, returns, route: null, ...more });
  const functions = empty ? [] : [
    fn('pbvex/tasks.ts', 'list', 'query', obj({ project: opt(id('projects')), limit: dflt(n, 50) }), { type: 'array', item: { type: 'any' } }),
    fn('pbvex/tasks.ts', 'add', 'mutation', obj({ text: s, status: dflt(lit('todo', 'doing', 'done'), 'todo') }), id('tasks')),
    fn('pbvex/tasks.ts', 'broken', 'query', null, null),
    fn('pbvex/tasks.ts', 'cleanup', 'mutation', obj({}), n, { visibility: 'internal' }),
    fn('pbvex/reports.ts', 'send', 'action', obj({ to: s, total: { type: 'int64' } }), { type: 'null' }, { visibility: 'internal' }),
    fn('pbvex/http.ts', 'hello', 'httpAction', null, null, { route: { method: 'GET', path: '/hello', prefix: '' } }),
    fn('pbvex/components/counter/store.ts', 'add', 'mutation', obj({ key: s, by: dflt(n, 1) }), n, { component: 'counter' }),
  ];
  const cleanup = functions.find((f) => f.export === 'cleanup');

  const accounts = {
    _superusers: [{ id: 'adminadminadmin', email: 'admin@example.com', verified: true, emailVisibility: false, created: '2026-11-02 09:00:00.000Z', updated: '2026-11-02 09:00:00.000Z' }],
    users: empty ? [] : Array.from({ length: 64 }, (_, i) => ({ id: raw(), email: `person${i + 1}@example.com`, name: ['Ada', 'Grace', 'Alan', 'Edsger'][i % 4], avatar: '', verified: i % 3 !== 0, emailVisibility: false, created: iso(began - i * 7e6).replace('T', ' '), updated: iso(began - i * 7e6).replace('T', ' ') })),
  };
  const groups = [
    { id: '_pb_users_auth_', name: 'users', admins: false, fields: [{ name: 'name', type: 'text', required: false }, { name: 'avatar', type: 'text', required: false }], signIn: { password: true, otp: false, mfa: false, oauth2: ['google'] } },
    { id: 'pbc_3142635823', name: '_superusers', admins: true, fields: [], signIn: { password: true, otp: false, mfa: false, oauth2: [] } },
  ];
  const own = Object.fromEntries([['verification', 'Verify your {APP_NAME} email'], ['passwordReset', 'Reset your {APP_NAME} password'], ['emailChange', 'Confirm your {APP_NAME} new email address']].map(([k, subject]) => [k, { subject, body: '<p>Hello,</p><p><a href="{APP_URL}/_/#/auth/{TOKEN}">Go on</a></p>', custom: false }]));
  for (const g of groups) {
    g.templates = structuredClone(own);
    const site = { name: 'google', clientId: 'acme.apps.example.com', displayName: 'Google', authURL: '', tokenURL: '', userInfoURL: '', clientSecret: 'secret' };
    g.settings = { signUp: g.admins ? 'closed' : 'open', selfDelete: true, password: { enabled: true }, otp: { enabled: false, duration: 180, length: 8 }, mfa: { enabled: false, duration: 600 }, oauth2: { enabled: !g.admins, providers: g.admins ? [] : [site] } };
  }
  // Secrets are never sent back.
  const shownGroup = (g) => ({ ...g, accounts: accounts[g.name].length, signIn: { password: g.settings.password.enabled, otp: g.settings.otp.enabled, mfa: g.settings.mfa.enabled, oauth2: g.settings.oauth2.enabled ? g.settings.oauth2.providers.map((p) => p.name) : [] }, settings: { ...g.settings, oauth2: { ...g.settings.oauth2, providers: g.settings.oauth2.providers.map(({ clientSecret, ...p }) => ({ ...p, hasSecret: !!clientSecret })) } } });
  const deployments = empty ? [] : [3, 2, 1].map((i) => ({ deploymentId: `dep_${createHash('sha256').update(`d${i}`).digest('hex')}`, createdAt: iso(began - (4 - i) * 8.64e7), activatedAt: iso(began - (4 - i) * 8.6e7), active: i === 3, previous: i === 2, bundle: { sha256: createHash('sha256').update(`b${i}`).digest('hex'), size: 48211 - (3 - i) * 700 }, counts: { functions: 7 - (3 - i), tables: 4, crons: 1, components: 1 } }));
  const files = empty ? [] : Array.from({ length: 7 }, (_, i) => ({ storageId: `pbv_${randomBytes(16).toString('hex')}`, filename: ['cat.svg', 'report.pdf', 'notes.txt'][i % 3], contentType: ['image/svg+xml', 'application/pdf', 'text/plain'][i % 3], size: 20480 * (i + 1), sha256: randomBytes(32).toString('hex'), createdBy: i % 2 ? `pocketbase:_pb_users_auth_:${accounts.users[i].id}` : '', createdAt: iso(began - i * 5e7), ...(i % 3 ? {} : { width: 640, height: 480, thumbs: ['100x100'] }) }));
  const never = '0001-01-01T00:00:00Z';
  const jobs = [];
  let cronsOn = true;
  const addJob = (status, f, at, more = {}) => { const j = { id: raw(), deploymentId: deployments[0]?.deploymentId ?? '', type: 'scheduled', status, scheduledAt: iso(at), started: status === 'pending' ? never : iso(at), finished: ['pending', 'running'].includes(status) ? never : iso(at + 340), attempts: status === 'pending' ? 0 : 1, leaseExpiresAt: never, function: f.name, component: f.component, args: {}, ...more }; jobs.unshift(j); return j; };
  if (!empty) {
    for (let i = 60; i > 0; i--) addJob(i % 11 ? 'completed' : 'failed', cleanup, began - i * 3.6e6, i % 11 ? { result: 3 } : { error: 'TypeError: cannot read properties of null', metadata: { errorType: 'handler_execution', errorMessage: 'TypeError: cannot read properties of null' } });
    addJob('pending', functions[4], began + 6e5, { args: { to: 'ada@example.com', total: integer(12) } });
  }

  const stream = randomBytes(4).toString('hex');
  const entries = [], runs = [];
  const log = (level, message, fields = {}) => entries.push({ seq: entries.length + 1, time: iso(Date.now()), level, message, fields });
  const ran = (f, outcome, durationMs, requestId, origin = 'rpc') => runs.push({ seq: runs.length + 1, time: iso(Date.now()), function: f.name, type: f.type, origin, durationMs, outcome, requestId });
  log('info', 'PBVex is ready', { address: '127.0.0.1:8090' });
  if (!empty) for (let i = 0; i < 90; i++) {
    const f = functions[i % 3], requestId = randomBytes(8).toString('hex');
    if (f.export === 'broken') log('error', 'PBVex function handler failed', { function: f.name, requestId, origin: 'rpc', failure: 'handler_execution', error: 'TypeError: cannot read properties of undefined\n    at broken (pbvex/tasks.ts:14:9)' });
    else log(i % 7 ? 'info' : 'warn', i % 7 ? `listed ${i} tasks` : 'the list is getting long', { function: f.name, requestId, origin: 'rpc' });
    ran(f, f.export === 'broken' ? 'handler_execution' : 'ok', 3 + (i % 9), requestId);
  }

  class Refused extends Error { constructor(status, code, message, data) { super(message); Object.assign(this, { status, code, data }); } }
  const bad = (m) => { throw new Refused(400, 'bad_request', m); };
  const lost = (m = 'Not found.') => { throw new Refused(404, 'not_found', m); };

  const fields = (component, table) => (tables.find((t) => t.component === component && t.name === table) ?? lost('Table not found.')).fields;
  function check(v, x, at) {
    const wrong = (want) => bad(`field "${at}": expected ${want}`);
    switch (v.type) {
      case 'optional': return x === undefined ? undefined : check(v.validator, x, at);
      case 'defaulted': return check(v.validator, x === undefined ? v.defaultValue : x, at);
    }
    if (x === undefined) bad(`field "${at}": missing required field`);
    if (v.type === 'string' && typeof x !== 'string') wrong('a string');
    if (v.type === 'number' && typeof x !== 'number') wrong('a number');
    if (v.type === 'boolean' && typeof x !== 'boolean') wrong('a boolean');
    if (v.type === 'int64' && !isInteger(x)) wrong('an integer');
    if (v.type === 'null' && x !== null) wrong('null');
    if (v.type === 'literal' && x !== v.value) wrong(JSON.stringify(v.value));
    if (v.type === 'id' && !String(x).startsWith('pbv2.')) wrong(`an id of ${v.tableName}`);
    if (v.type === 'array') { if (!Array.isArray(x)) wrong('an array'); x.forEach((y, i) => check(v.item, y, `${at}[${i}]`)); }
    if (v.type === 'object') { if (typeof x !== 'object' || !x) wrong('an object'); return whole(v.shape, x, `${at}.`); }
    if (v.type === 'union' && !v.validators.some((b) => { try { check(b, x, at); return true; } catch { return false; } })) wrong('another value');
    return x;
  }
  function whole(shape, d, prefix = '') {
    for (const k of Object.keys(d)) if (!(k in shape)) bad(`field "${prefix}${k}": unknown field`);
    return Object.fromEntries(Object.entries(shape).map(([k, v]) => [k, check(v, d[k], prefix + k)]).filter(([, x]) => x !== undefined));
  }
  const plain = (v) => (isInteger(v) ? Buffer.from(v.$integer, 'base64').readBigInt64LE() : v);
  const at = (d, path) => path.split('.').reduce((x, k) => x?.[k], d);
  const rank = (v) => (v === undefined ? 0 : v === null ? 1 : { bigint: 2, number: 3, boolean: 4, string: 5 }[typeof v] ?? 6);
  const order = (a, b) => { [a, b] = [plain(a), plain(b)]; return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); };
  function test(e, d) {
    if (e.op === 'and') return e.args.every((x) => test(x, d));
    if (e.op === 'or') return e.args.some((x) => test(x, d));
    if (e.op === 'not') return !test(e.args[0], d);
    const [a, b] = (e.args ?? bad('invalid filter expression')).map((x) => (x.op === 'field' ? at(d, x.field) : x.value));
    const c = order(a, b);
    return { eq: c === 0, neq: c !== 0, lt: c < 0, lte: c <= 0, gt: c > 0, gte: c >= 0 }[e.op] ?? bad('invalid filter expression');
  }
  function page(list, { limit = 50, cursor }, scope) {
    limit = Number(limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 200) bad('Invalid limit.');
    let from = 0;
    if (cursor) {
      const [of, i] = Buffer.from(cursor, 'base64url').toString().split('|');
      if (of !== scope || !(i >= 0)) bad('Invalid cursor.');
      from = Number(i);
    }
    return [list.slice(from, from + limit), from + limit < list.length ? b64url(`${scope}|${from + limit}`) : null];
  }
  const hash = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 10);
  const find = (component, docId) => {
    const table = (() => { try { return JSON.parse(Buffer.from(docId.split('.')[2], 'base64url')).t; } catch { return bad('invalid id'); } })();
    const list = docs.get(`${component}/${table}`) ?? lost('Document not found.');
    return { table, list, i: list.findIndex((d) => d._id === docId) };
  };
  const kept = (list, name, q, match) => {
    const limit = Number(q.limit ?? 50);
    const hit = list.filter((x) => (!q.after || x.seq > q.after) && (!q.before || x.seq < q.before) && match(x)).reverse().slice(0, limit);
    return { stream, [name]: hit, oldest: list[0]?.seq ?? null, newest: list.at(-1)?.seq ?? null };
  };
  const token = (a, group, kind = 'auth', more = {}) => `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ collectionId: group, exp: Math.floor(Date.now() / 1000) + 86400, id: a.id, type: kind, ...more })}.${b64url('signature')}`;
  const opened = (t) => { try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url')); } catch { return {}; } };
  const group = (name) => groups.find((g) => g.name === name || g.id === name) ?? lost('Missing or invalid auth collection context.');
  const wrong = (field, message) => { throw new Refused(400, undefined, 'An error occurred while validating the submitted data.', { [field]: { code: 'validation', message } }); };
  const levels = ['debug', 'info', 'warn', 'error'];
  const links = new Map();

  function admin(method, path, q, body) {
    const [part, a, b, c] = path.split('/').slice(1).map(decodeURIComponent);
    if (old) lost();
    switch (`${method} ${part}`) {
      case 'GET overview': return { version: '2.0.0', startedAt: iso(began), now: iso(Date.now()), activeDeployment: deployments.find((d) => d.active) ?? null, databaseBytes: 5242880, counts: { tables: tables.length, documents: [...docs.values()].reduce((x, l) => x + l.length, 0), files: files.length, fileBytes: files.reduce((x, f) => x + f.size, 0), accounts: accounts.users.length, admins: accounts._superusers.length, jobs: Object.fromEntries(['pending', 'running', 'completed', 'failed', 'canceled'].map((x) => [x, jobs.filter((j) => j.status === x).length])) } };
      case 'GET deployments': return a ? { ...(deployments.find((d) => d.deploymentId === a) ?? lost('Deployment not found.')), manifest: { protocolVersion: 'v1', deploymentId: a, functions: functions.map((f) => ({ name: f.name })) } } : { deployments };
      case 'GET tables': return { tables: tables.map((t) => ({ ...t, documents: docs.get(`${t.component}/${t.name}`).length })) };
      case 'POST documents': {
        if (a === 'query') {
          const { component = '', table, index, filter, order: way = 'desc', limit, cursor } = body;
          fields(component, table);
          const by = index ? (tables.find((t) => t.component === component && t.name === table).indexes?.find((x) => x.name === index.name) ?? bad('invalid index')).fields : [];
          const list = docs.get(`${component}/${table}`).filter((d) => !filter || test(filter, d)).sort((x, y) => { for (const f of by) { const o = order(at(x, f), at(y, f)); if (o) return o; } return x._creationTime - y._creationTime; });
          if (way === 'desc') list.reverse();
          const [documents, nextCursor] = page(list, { limit, cursor }, hash({ component, table, index, filter, way }));
          return { documents, nextCursor };
        }
        const { component = '' } = body;
        if (a === 'delete') {
          const found = body.ids.map((x) => find(component, x));
          let deleted = 0;
          for (const [k, { list }] of found.entries()) { const i = list.findIndex((d) => d._id === body.ids[k]); if (i >= 0) { list.splice(i, 1); deleted++; } }
          return { deleted };
        }
        return [201, { document: put(component, body.table, whole(fields(component, body.table), body.document), Date.now()) }];
      }
      case 'GET documents': { const f = find(q.component ?? '', a); return f.i < 0 ? lost('Document not found.') : { table: f.table, document: f.list[f.i] }; }
      case 'PATCH documents': {
        const { component = '', set = {}, unset = [] } = body;
        const f = find(component, a);
        if (f.i < 0) lost('Document not found.');
        const { _id, _creationTime, ...rest } = { ...f.list[f.i], ...set };
        for (const k of unset) delete rest[k];
        return { document: (f.list[f.i] = { _id, _creationTime, ...whole(fields(component, f.table), rest) }) };
      }
      case 'GET functions': return { deploymentId: deployments[0]?.deploymentId, functions };
      case 'POST functions': {
        const f = functions.find((x) => x.name === body.name) ?? lost('Function not found.');
        if (f.type === 'httpAction') bad('An HTTP action can’t be run here.');
        const requestId = randomBytes(8).toString('hex');
        const done = (ok, more) => { ran(f, ok ? 'ok' : more.failure, 12, requestId, 'admin'); return { ok, durationMs: 12, requestId, logs: [{ time: iso(Date.now()), level: 'info', message: `ran as ${body.as?.id ?? 'nobody'}` }], ...more }; };
        if (f.export === 'broken') { log('error', 'PBVex function handler failed', { function: f.name, requestId, origin: 'admin', failure: 'handler_execution' }); return done(false, { failure: 'handler_execution', error: 'TypeError: cannot read properties of undefined', data: null }); }
        let args;
        try { args = f.args ? whole(f.args.shape, body.args) : body.args; } catch (e) { return done(false, { failure: 'invalid_arguments', error: e.message, data: null }); }
        if (f.export === 'list') return done(true, { value: docs.get('/tasks').slice(0, Math.min(args.limit, 3)) });
        if (f.export === 'add') return done(true, { value: put('', 'tasks', { ...args, done: false }, Date.now())._id });
        return done(true, { value: 3 });
      }
      case 'GET logs': return kept(entries, 'entries', q, (x) => (!q.level || levels.indexOf(x.level) >= levels.indexOf(q.level)) && (!q.function || x.fields.function === q.function) && (!q.requestId || x.fields.requestId === q.requestId) && (!q.search || x.message.toLowerCase().includes(q.search.toLowerCase())));
      case 'GET runs': return kept(runs, 'runs', q, (x) => (!q.function || x.function === q.function) && (!q.outcome || x.outcome === q.outcome || (q.outcome === 'failed' && x.outcome !== 'ok')));
      case 'GET crons': return { on: cronsOn, crons: cleanup ? [{ name: 'cleanup', schedule: '0 3 * * *', function: cleanup.name, args: {}, nextRun: cronsOn ? iso(new Date().setUTCHours(27, 0, 0, 0)) : null }] : [] };
      case 'POST crons': if (!b && (a === 'on' || a === 'off')) { cronsOn = a === 'on'; return { on: cronsOn }; } if (a !== 'cleanup' || b !== 'run') lost('No such schedule.'); return { jobId: addJob('completed', cleanup, Date.now(), { result: 3 }).id };
      case 'GET files': { const list = files.filter((f) => (!q.search || f.filename.includes(q.search) || f.storageId === q.search) && (!q.type || f.contentType.startsWith(q.type))); const [x, nextCursor] = page(list, q, hash([q.search, q.type])); return { files: x, nextCursor, total: files.length, totalBytes: files.reduce((t, f) => t + f.size, 0) }; }
      case 'POST files': { const f = files.find((x) => x.storageId === a) ?? lost('File not found.'); const key = raw(); links.set(key, f); return { path: `${V1}/storage/${a}?t=${key}`, expiresAt: iso(Date.now() + 9e5) }; }
      case 'DELETE files': { const i = files.findIndex((x) => x.storageId === a); if (i < 0) lost('File not found.'); files.splice(i, 1); return [204]; }
      case 'GET groups': return { groups: groups.map(shownGroup) };
      case 'PATCH groups': {
        const g = group(a);
        for (const [k, t] of Object.entries(body.templates ?? {})) {
          if (t && !t.body.includes('{TOKEN}')) bad(`templates.${k}.body must contain {TOKEN}, or nobody could follow its link.`);
          g.templates[k] = t ? { ...t, custom: true } : own[k];
        }
        if (body.settings) {
          const to = structuredClone(g.settings);
          for (const [k, v] of Object.entries(body.settings)) {
            if (!(k in to)) bad(`Unknown member "${k}" in settings.`);
            to[k] = k === 'signUp' || k === 'selfDelete' ? v : { ...to[k], ...v };
          }
          to.oauth2.providers = to.oauth2.providers.map((p) => {
            const full = { ...g.settings.oauth2.providers.find((x) => x.name === p.name), ...p };
            if (!full.clientId) bad(`${p.name} needs a clientId.`);
            if (!full.clientSecret) bad(`${p.name} needs a clientSecret.`);
            return full;
          });
          if (to.oauth2.enabled && !to.oauth2.providers.length) bad('settings.oauth2 needs at least one provider before it can be enabled.');
          const ways = [to.password, to.otp, to.oauth2].filter((x) => x.enabled).length;
          if (!ways) bad('Nobody could sign in with these settings. Leave at least one way enabled.');
          if (to.mfa.enabled && ways < 2) bad('A second step needs two ways to sign in, or nobody could finish.');
          g.settings = to;
        }
        return shownGroup(g);
      }
      case 'GET accounts': { const all = accounts[group(q.group).name]; const [x, nextCursor] = page(all.filter((u) => !q.search || u.email.includes(q.search) || u.id === q.search), q, hash([q.group, q.search])); return { accounts: x, nextCursor, total: all.length }; }
      case 'POST accounts': if (c !== 'sign-out' || !accounts[group(a).name].some((u) => u.id === b)) lost('Account not found.'); return [204];
      case 'GET settings': return { appUrl: 'https://app.example.com', listen: '127.0.0.1:8090', dev: false, functions: { timeoutMs: 30000 }, storage: { backend: 'disk', bucket: null, endpoint: null, basePath: `${V1}/storage`, baseUrl: '', maxFileBytes: 67108864, maxFiles: 0, tokenMaxBytes: 0, allowedTypes: [], uploadTtlMs: 3600000, urlTtlMs: 900000, publicCacheMs: 300000 }, mail: { configured: !empty, host: empty ? '' : 'smtp.example.com', port: 587, tls: false, username: true, password: true, senderName: 'Support', senderAddress: 'support@example.com', appName: 'Acme' }, pages: { publicDir: './pb_public', indexFallback: true }, devDeployToken: false, limits: empty ? null : { uploadBytes: 67108864, argsBytes: 1048576, returnBytes: 1048576, timeoutMs: 30000 }, variables: empty ? [] : [{ name: 'STRIPE_KEY', component: 'payments', set: false }, { name: 'COUNTER_SEED', component: 'counter', set: true }] };
    }
    return lost();
  }

  function answer(method, path, q, body, who) {
    if (path.startsWith('/api/collections/')) {
      const [name, action, rid] = path.split('/').slice(3).map(decodeURIComponent);
      const g = group(name), list = accounts[g.name];
      if (action === 'auth-with-password') { const a = list.find((x) => x.email === body.identity); if (!a || body.password !== (a.password ?? 'password123')) throw new Refused(400, undefined, 'Failed to authenticate.', {}); return { token: token(a, g.id), record: a }; }
      if (action === 'auth-refresh') { const a = list.find((x) => x.id === who.id); return { token: token(a, g.id), record: a }; }
      if (action.startsWith('request-')) return [204];
      if (action === 'auth-methods') return { password: { enabled: true } };
      if (action === 'confirm-verification' && body.password === 'wrong') wrong('password', 'Missing or invalid auth record password.');
      if (action.startsWith('confirm-')) { if (opened(body.token).type === undefined) wrong('token', 'Invalid or expired token.'); if (action === 'confirm-password-reset' && body.password !== body.passwordConfirm) wrong('passwordConfirm', 'Values don’t match.'); return [204]; }
      if (action === 'records') {
        const { password, passwordConfirm, ...rest } = body ?? {};
        if (password !== undefined && (password.length < 8 || password !== passwordConfirm)) wrong('password', 'Must be at least 8 character(s).');
        if (rest.email && list.some((x) => x.email === rest.email && x.id !== rid)) wrong('email', 'Value must be unique.');
        const now = iso(Date.now()).replace('T', ' ');
        if (method === 'POST') { const a = { id: raw(), verified: false, emailVisibility: false, ...rest, created: now, updated: now }; list.unshift(a); return a; }
        const i = list.findIndex((x) => x.id === rid);
        if (i < 0) lost('The requested resource wasn\'t found.');
        if (method === 'DELETE') { if (g.admins && list.length === 1) throw new Refused(400, undefined, 'You can\'t delete the only existing superuser.', {}); list.splice(i, 1); return [204]; }
        return Object.assign(list[i], rest, { updated: now });
      }
    }
    if (path.startsWith(`${V1}/admin/`)) return admin(method, path.slice(`${V1}/admin`.length), q, body ?? {});
    if (path.startsWith(`${V1}/jobs`)) {
      const [jid, verb] = path.slice(`${V1}/jobs`.length).split('/').slice(1);
      if (!jid) { const list = jobs.filter((j) => !q.status || j.status === q.status); const [items, nextCursor] = page(list, q, hash(q.status ?? '')); return { total: list.length, items, limit: 50, hasMore: !!nextCursor, ...(nextCursor ? { nextCursor } : {}) }; }
      const j = jobs.find((x) => x.id === jid) ?? lost('Job not found.');
      if (!verb) return j;
      if (['pending', 'running'].includes(j.status) !== (verb === 'cancel')) bad('Job state does not allow this operation.');
      Object.assign(j, verb === 'cancel' ? { status: 'canceled', finished: iso(Date.now()) } : { status: 'pending', scheduledAt: iso(Date.now()), started: never, finished: never, attempts: 0, error: undefined, metadata: undefined, result: undefined });
      return { [verb === 'cancel' ? 'canceled' : 'retried']: true };
    }
    const move = path.match(/^\/api\/pbvex\/deployments\/([^/]+)\/(activate|rollback)$/);
    if (move && method === 'POST') {
      const d = deployments.find((x) => x.deploymentId === move[1]) ?? lost('Deployment not found.');
      if (d.counts.functions === 5) { log('warn', 'PBVex deployment refused', { code: 'activation_failed', error: 'table "tasks": 12 documents don’t fit the schema', requestId: body?.requestId }); throw new Refused(400, 'activation_failed', 'Activation failed.'); }
      if (move[2] === 'rollback' && !d.active) throw new Refused(400, 'activation_failed', 'Activation failed.');
      const to = move[2] === 'rollback' ? deployments.find((x) => x.previous) : d, from = deployments.find((x) => x.active);
      for (const x of deployments) x.previous = x === from;
      from.active = false; to.active = true; to.activatedAt = iso(Date.now());
      return to;
    }
    return lost();
  }

  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const path = url.pathname;
    const requestId = randomBytes(8).toString('hex');
    if (path === '/_') { res.writeHead(302, { location: '/_/' }).end(); return; }
    if (path.startsWith('/_/')) {
      const name = path === '/_/' ? 'index.html' : normalize(path.slice(3));
      const data = await readFile(join(BUILD, name)).catch(() => null);
      res.writeHead(data ? 200 : 404, { 'content-type': types[extname(name)] ?? 'text/plain', 'cache-control': name.startsWith('_app/immutable') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "frame-ancestors 'none'" }).end(data ?? 'not found');
      return;
    }
    if (path.startsWith(`${V1}/storage/`)) {
      const f = links.get(url.searchParams.get('t'));
      res.writeHead(f ? 200 : 404, { 'content-type': f?.contentType.startsWith('image') ? 'image/svg+xml' : 'text/plain' }).end(f ? '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#8fb5f2"/><circle cx="320" cy="240" r="120" fill="#234e96"/></svg>' : '');
      return;
    }
    let text = '';
    for await (const part of req) text += part;
    const say = (status, body) => res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(body === undefined ? undefined : JSON.stringify(body));
    try {
      const who = opened((req.headers.authorization ?? '').replace(/^Bearer /, ''));
      if (path.startsWith(V1) && who.collectionId !== 'pbc_3142635823') throw new Refused(401, 'unauthorized', 'Unauthorized.');
      const out = answer(req.method, path, Object.fromEntries(url.searchParams), text ? JSON.parse(text) : undefined, who);
      Array.isArray(out) ? say(...out) : say(200, out);
    } catch (e) {
      if (!(e instanceof Refused)) console.error(e);
      const last = entries.at(-1);
      if (last && last.fields.requestId === undefined && e.code === 'activation_failed') last.fields.requestId = requestId;
      say(e.status ?? 500, e.code ? { error: true, code: e.code, message: e.message, requestId } : { status: e.status ?? 500, message: e.message, data: e.data ?? {} });
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, token: token(accounts._superusers[0], 'pbc_3142635823'), close: () => { server.closeAllConnections(); server.close(); } })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--port');
  const { url } = await start({ port: at > 0 ? Number(process.argv[at + 1]) : 0, empty: process.argv.includes('--empty'), old: process.argv.includes('--old') });
  console.log(`${url}/_/`);
}
