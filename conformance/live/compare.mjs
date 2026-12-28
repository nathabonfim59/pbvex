// Runs the same steps against two servers and reports every answer that differs.
// usage: PBVEX_REPO=… node compare.mjs URL_A URL_B ARTIFACT.json [SEED] [QUERIES]
// Both servers need the administrator root@example.com with the password password1234, and an empty database.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { deflateSync, crc32 } from 'node:zlib';
import { setTimeout as sleep } from 'node:timers/promises';

const { Client } = await import(`${process.env.PBVEX_REPO}/packages/client/dist/index.js`);
const [urlA, urlB, file, seed = '1', count = '1500'] = process.argv.slice(2);
const artifact = JSON.parse(readFileSync(file, 'utf8'));
const fn = Object.fromEntries(artifact.manifest.functions.map((f) => [f.modulePath.replace(/^pbvex\/|\.ts$/g, '').replace('components/', '').replace('/store', '') + '.' + f.exportName, f.name]));

const target = createServer(async (q, r) => {
  let body = ''; for await (const c of q) body += c;
  if (q.url === '/go') return r.writeHead(302, { location: '/other' }).end('moved');
  r.writeHead(202, { 'content-type': 'application/json', 'x-seen': q.headers['x-a'] ?? '' }).end(JSON.stringify({ method: q.method, body, a: q.headers['x-a'] }));
});
await new Promise((ok) => target.listen(0, '127.0.0.1', ok));
const out = `http://127.0.0.1:${target.address().port}`;

const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const n = Buffer.alloc(4); n.writeUInt32BE(d.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
const png = (w, h) => { const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; const rows = []; for (let y = 0; y < h; y++) { rows.push(0); for (let x = 0; x < w; x++) rows.push(x * 9 & 255, y * 7 & 255, 90); } return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))]); };
const int64 = (n) => { const b = Buffer.alloc(8); b.writeBigInt64LE(BigInt(n)); return { $integer: b.toString('base64') }; };

function random(n) { return () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function specs(total) {
  const r = random(Number(seed)); const pick = (a) => a[Math.floor(r() * a.length)];
  const field = () => pick(['n', 'group', 'rank', 'flag', 'meta', 'meta.category', 'meta.size', 'tags', 'big', '_creationTime', 'nothing']);
  const value = () => pick([0, 1, 5, 7.5, -3, 'a', 'b', 'c', '', 'é', true, false, null, ['x'], []]);
  const operand = () => (r() < 0.6 ? ['field', field()] : r() < 0.1 ? ['int', String(Math.floor(r() * 9) - 4)] : ['lit', value()]);
  const number = (d) => (d > 1 || r() < 0.4 ? (r() < 0.6 ? ['field', pick(['n', 'rank', 'meta.size', 'big'])] : ['lit', pick([0, 1, 2, 3, 0.5, -7])]) : r() < 0.15 ? ['neg', number(d + 1)] : [pick(['add', 'sub', 'mul', 'div', 'mod']), number(d + 1), number(d + 1)]);
  const test = (d) => { const k = r(); if (d < 3 && k < 0.2) return [pick(['and', 'or']), test(d + 1), test(d + 1)]; if (d < 3 && k < 0.3) return ['not', test(d + 1)]; const op = pick(['eq', 'neq', 'lt', 'lte', 'gt', 'gte']); return k < 0.5 ? [op, number(0), number(0)] : [op, operand(), operand()]; };
  return Array.from({ length: total }, () => {
    const s = { end: pick(['collect', 'collect', 'take', 'first', 'unique', 'pages', 'pages']), count: pick([1, 2, 3, 7, 50, 0]) };
    if (s.end === 'pages' && s.count === 0) s.count = 5;
    const k = r();
    if (k < 0.7) {
      const [index, fields] = pick([['by_group_n', ['group', 'n']], ['by_rank', ['rank']], ['by_category', ['meta.category', 'meta.size']], ['by_big', ['big']]]);
      s.index = index; s.range = [];
      const of = (f) => (f === 'big' ? { int: String(Math.floor(r() * 9) - 4) } : f === 'n' || f === 'meta.size' ? pick([0, 3, 5, 9, 20.5]) : f === 'rank' ? value() : pick(['a', 'b', 'c', '']));
      let i = 0; while (i < fields.length && r() < 0.6) { s.range.push(['eq', fields[i], of(fields[i])]); i++; }
      if (i < fields.length && r() < 0.6) { if (r() < 0.7) s.range.push([pick(['gt', 'gte']), fields[i], of(fields[i])]); if (r() < 0.7) s.range.push([pick(['lt', 'lte']), fields[i], of(fields[i])]); }
      if (r() < 0.05) s.range.push(['eq', pick(fields), of(fields[0])]);
    }
    if (r() < 0.6) s.filter = test(0);
    if (r() < 0.6) s.order = pick(['asc', 'desc']);
    return s;
  });
}

async function run(url) {
  const lines = []; const ids = new Map();
  const counts = {};
  const clean = (x) => JSON.parse(JSON.stringify(x ?? null).replace(/\\?"_creationTime\\?":[\d.]+/g, '"_creationTime":0').replaceAll('\\"_creationTime":0', '"_creationTime":0')
    .replace(/pbv2\.[\w.-]+|pbv_[0-9a-f]{32}|dep_[0-9a-f]{64}|\b[0-9a-f]{64}\b|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (m) => { if (!ids.has(m)) ids.set(m, `<${/^[0-9a-f]{64}$/.test(m) ? 'hex' : m.slice(0, 4)}${counts[m.slice(0, 4)] = (counts[m.slice(0, 4)] ?? 0) + 1}>`); return ids.get(m); })
    .replace(/\d{4}-\d\d-\d\d[T ][\d:.]+Z/g, 'TIME').replace(/http:\/\/(127\.0\.0\.1|localhost):\d+/g, 'HOST').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, 'JWT').replace(/exp=\d+/g, 'exp=E').replace(/&sub=pocketbase[^&"]+/g, '&sub=S').replace(/([?&])(nonce|sig|v)=[^&"]+/g, '$1$2=N').replace(/&sig=N(.*?)(?=")/g, '$1&sig=N').replace(/"(result|id)":"[a-z0-9]{15}"/g, '"$1":"ID"').replace(/kid=[^&"]+/g, 'kid=K'));
  const say = (step, x) => lines.push([step, clean(x)]);
  const ask = async (method, path, body, headers = {}) => {
    const raw = body instanceof Uint8Array || typeof body === 'string';
    const r = await fetch(path.startsWith('http') ? path : url + path, { method, redirect: 'manual', headers: { ...(body === undefined || raw ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
    const bytes = Buffer.from(await r.arrayBuffer()); let json; try { json = JSON.parse(bytes.toString()); } catch { json = { text: bytes.length > 300 ? `${bytes.length} bytes` : bytes.toString() }; }
    if (json && json.requestId) json.requestId = 'R';
    // Which part of a bad filter is reported first isn't part of the contract.
    if (typeof json?.result === 'string' && /^threw .*database error/.test(json.result)) json.result = 'threw';
    return { status: r.status, json, headers: r.headers, bytes };
  };
  const auth = async (group, identity, password) => { const r = await ask('POST', `/api/collections/${group}/auth-with-password`, { identity, password }); return { authorization: `Bearer ${r.json.token}` }; };
  const admin = await auth('_superusers', 'root@example.com', 'password1234');
  const up = await ask('POST', '/api/pbvex/deployments', artifact, admin); say('upload', [up.status, up.json]);
  say('upload again', (await ask('POST', '/api/pbvex/deployments', artifact, admin)).status);
  say('activate', (await ask('POST', `/api/pbvex/deployments/${up.json.deploymentId}/activate`, { atomic: true }, admin)).status);
  const call = async (name, args = {}, headers = {}) => { const r = await ask('POST', '/api/pbvex/call', { name: fn[name] ?? name, args }, headers); return [r.status, r.json]; };
  const step = async (label, name, args, headers) => { const r = await call(name, args, headers); say(label, r); return r[1].result; };

  // Values and validators.
  for (const v of [null, true, 0, -0.5, 1e21, 1e-7, 123456789012, 'text', 'é👍\u0000\u2028', [], [1, [2]], {}, { b: 1, a: { c: [null] } }, int64(5), int64('-9223372036854775808'), { $bytes: 'AP9C' }, { $bytes: '!!' }, { $integer: 'AQA=' }, { $other: 1 }, { __proto__x: 1 }, { ['a'.repeat(200)]: 1 }]) await step('echo ' + JSON.stringify(v).slice(0, 40), 'things.echo', { value: v });
  for (const a of [{ a: 1 }, { a: '1' }, {}, { a: 1, b: null }, { a: 1, zz: 1 }, { a: 1, c: 'x' }, { a: 1, c: 'y' }, { a: 1, c: int64(3) }, { a: 1, c: { $bytes: '' } }, { a: 1, t: { name: 'r', children: [{ name: 'c', children: [] }] } }, { a: 1, t: { name: 'r', children: [{ name: 5, children: [] }] } }, [], null, 5]) await step('strict ' + JSON.stringify(a), 'things.strict', a);
  await step('lying', 'things.lying'); JSON.parse((await call('things.language'))[1].result).forEach((x, i) => say(`language ${i}`, x));
  await step('internal', 'things.add', { a: 1, b: 2 }); await step('unknown', 'nothing.here');

  // People.
  say('sign up', await ask('POST', '/api/collections/users/records', { email: 'ann@example.com', password: 'password1', passwordConfirm: 'password1', name: 'Ann' }).then((r) => [r.status, { ...r.json, id: 0, created: 0, updated: 0 }]));
  for (const bad of [{ email: 'ann@example.com', password: 'password1', passwordConfirm: 'password1' }, { email: 'x', password: 'password1', passwordConfirm: 'password1' }, { email: 'b@example.com', password: 'short', passwordConfirm: 'short' }, { email: 'b@example.com', password: 'password1', passwordConfirm: 'password2' }, {}]) say('refused sign up ' + JSON.stringify(bad), await ask('POST', '/api/collections/users/records', bad).then((r) => [r.status, r.json]));
  const ann = await auth('users', 'ann@example.com', 'password1');
  say('wrong password', await ask('POST', '/api/collections/users/auth-with-password', { identity: 'ann@example.com', password: 'nope' }).then((r) => [r.status, r.json]));
  say('auth methods', await ask('GET', '/api/collections/users/auth-methods').then((r) => [r.status, r.json]));
  say('who', await call('things.who', {}, ann).then(([s, j]) => [s, Object.keys(j.result ?? {}).sort(), j.result?.email, j.result?.name]));
  await step('nobody', 'things.who'); await step('bad token', 'things.who', {}, { authorization: 'Bearer nonsense' });

  // Documents.
  const items = []; const r = random(99); const pick = (a) => a[Math.floor(r() * a.length)];
  for (let n = 0; n < 60; n++) items.push({ n, group: pick(['a', 'b', 'c']), ...(r() < 0.8 ? { rank: pick([0, 1, 5, 5, 7.5, -3, 'a', 'b', 'é', '', true, false, null]) } : {}), ...(r() < 0.6 ? { big: int64(Math.floor(r() * 9) - 4) } : {}), ...(r() < 0.6 ? { meta: { category: pick(['a', 'b', 'c']), ...(r() < 0.6 ? { size: pick([0, 3, 5, 9]) } : {}) } } : {}), ...(r() < 0.4 ? { tags: pick([[], ['x'], ['x', 'y']]) } : {}), ...(r() < 0.3 ? { flag: true } : {}), ...(r() < 0.2 ? { raw: { $bytes: 'AQI=' }, counts: { b: 2, a: 1 } } : {}) });
  const made = [];
  // One millisecond apart, because the order of documents of the same millisecond is random.
  for (const i of items) { made.push((await call('data.add', { items: [i] }))[1].result?.[0]); await sleep(3); }
  say('add', made);
  for (const i of [0, 7, 31]) await step(`get ${i}`, 'data.get', { id: made[i] });
  await step('get by a bad id', 'data.get', { id: 'nonsense' }); await step('get by a broken id', 'data.get', { id: made[0].slice(0, -2) + 'xx' });
  for (const w of [{ n: 100 }, { meta: { category: 'z' } }, { nothing: 1 }, { n: 'x' }, { _id: 'x' }, {}, null, { flag: null }]) await step('patch ' + JSON.stringify(w), 'data.patch', { id: made[3], with: w });
  await step('unset', 'data.unset', { id: made[4] });
  for (const w of [{ n: 101, group: 'a' }, { n: 5 }, { n: 1, group: 'a', _creationTime: 5 }]) await step('replace ' + JSON.stringify(w), 'data.replace', { id: made[5], with: w });
  await step('remove', 'data.remove', { id: made[6] }); await step('remove again', 'data.remove', { id: made[6] }); await step('patch removed', 'data.patch', { id: made[6], with: { n: 1 } });
  const l = await step('link', 'data.link', { item: made[1], label: 'one' }); await step('linked', 'data.linked', { item: made[1] }); await step('wrong table', 'data.get', { id: l });
  for (const [t, id] of [['items', made[1]], ['links', made[1]], ['links', l], ['items', 'x'], ['nothing', l]]) await step(`normalize ${t} ${items.length}`, 'data.normalize', { table: t, id });
  for (const how of ['app', 'plain', 'value', 'bad insert', 'extra field', 'system field', 'table', 'caught', 'none']) await step('undo ' + how, 'data.undo', { how });
  await step('notes after undo', 'data.notes');
  await step('left', 'counter.push', { value: 'x' });
  for (const side of ['left', 'right']) for (const f of ['push', 'all', 'root']) { const name = Object.values(fn).find((n) => n.includes(`_${side}_store_${f}`)) ?? artifact.manifest.functions.find((x) => x.name.includes(`_${side}_store_${f}`)).name; await step(`${side} ${f}`, name, f === 'push' ? { value: side } : {}); }

  // Queries, many at a time.
  const all = specs(Number(count)); const answers = new Array(all.length); let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (next < all.length) { const i = next++; answers[i] = await call('data.search', { spec: JSON.stringify(all[i]) }); } }));
  all.forEach((s, i) => say('search ' + JSON.stringify(s), answers[i]));

  await step('full scan', 'data.search', { spec: '{"scan":true,"end":"first"}' });

  // Actions.
  for (const what of ['sum', 'write', 'app', 'wrong kind', 'bad args', 'loop', 'recurse', 'db', 'bad http', 'email']) await step('act ' + what, 'things.act', { do: what });
  await step('act http', 'things.act', { do: 'http', url: out + '/x' }); await step('act http redirect', 'things.act', { do: 'http', url: out + '/go' });
  await step('act http nowhere', 'things.act', { do: 'http', url: 'http://127.0.0.1:1/' }).catch(() => 0);

  // HTTP actions.
  // Every request names its origin, because the old server only then says who may read the reply.
  const web = async (label, method, path, body, headers) => { const r = await ask(method, path, body, { origin: 'https://site.example', ...headers }); say(label, [r.status, r.json, ...['content-type', 'x-mine', 'cache-control', 'access-control-allow-origin', 'allow'].map((h) => r.headers.get(h))]); };
  await web('hook', 'POST', '/api/pbvex/hook/in?a=1&b=ä', 'raw ä', { 'content-type': 'text/x-odd', origin: 'https://site.example' });
  await web('hook wrong method', 'GET', '/api/pbvex/hook/in'); await web('page', 'GET', '/api/pbvex/page'); await web('empty', 'GET', '/api/pbvex/empty'); await web('head', 'HEAD', '/api/pbvex/page');
  await web('broken', 'GET', '/api/pbvex/broken'); await web('refused', 'GET', '/api/pbvex/refused'); await web('no route', 'GET', '/api/pbvex/none'); await web('preflight', 'OPTIONS', '/api/pbvex/call', undefined, { origin: 'https://site.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' });
  await web('health', 'GET', '/api/health'); await web('call by GET', 'GET', '/api/pbvex/call'); await web('nothing', 'GET', '/api/none');

  // Files.
  const uploaded = async (label, f, body, headers) => { const to = await call(f); const path = new URL(to[1].result, url).pathname; const r = await ask('POST', url + path, body, headers); say(label, [r.status, r.json]); say(label + ' again', await ask('POST', url + path, body, headers).then((x) => [x.status, x.json])); return r.json.storageId; };
  const text = await uploaded('upload text', 'things.uploadUrl', 'hello files', { 'content-type': 'text/plain', 'x-upload-filename': 'a b.txt' }); await uploaded('upload a bad name', 'things.uploadUrl', 'hello files', { 'content-type': 'text/plain', 'x-upload-filename': 'a ä.txt' }); await uploaded('upload an escaped name', 'things.uploadUrl', 'hello files', { 'content-type': 'text/plain', 'x-upload-filename': 'a%20b.txt' });
  const photo = await uploaded('upload photo', 'things.photoUrl', png(24, 12), { 'content-type': 'image/png', 'x-upload-filename': 'p.png' });
  await uploaded('upload text as photo', 'things.photoUrl', 'hello', { 'content-type': 'image/png' }); await uploaded('upload nothing', 'things.uploadUrl', '', { 'content-type': 'text/plain' }); await uploaded('upload markup', 'things.uploadUrl', '<html><script>1</script>', { 'content-type': 'text/plain' });
  await step('file info', 'things.fileInfo', { id: text }); await step('photo info', 'things.fileInfo', { id: photo });
  for (const mode of ['identity', 'capability', 'public', 'odd']) {
    const [, j] = await call('things.fileUrl', { id: photo, mode }, ann); say('file url ' + mode, j);
    if (typeof j.result !== 'string') continue;
    const u = new URL(j.result, url); const at = url + u.pathname + u.search; const and = u.search ? '&' : '?';
    const get = async (label, a, h) => { const x = await ask('GET', a, undefined, h); say(`${label} ${mode}`, [x.status, x.json.text ? x.bytes.length : x.json, ...['content-type', 'etag', 'content-range', 'content-disposition', 'cache-control', 'accept-ranges', 'x-content-type-options', 'content-security-policy'].map((k) => x.headers.get(k))]); return x; };
    const whole = await get('get', at, ann); await get('get unsigned in', at); await get('get part', at, { ...ann, range: 'bytes=2-5' }); await get('get tail', at, { ...ann, range: 'bytes=-4' }); await get('get beyond', at, { ...ann, range: 'bytes=99999-' }); await get('get same', at, { ...ann, 'if-none-match': whole.headers.get('etag') ?? '"x"' });
    for (const thumb of ['8x8', '0x6', '10x5f', '9x9']) { const x = await ask('GET', at + and + 'thumb=' + thumb, undefined, ann); say(`thumb ${thumb} ${mode}`, [x.status, x.headers.get('content-type'), x.bytes[0] === 137 ? [x.bytes.readUInt32BE(16), x.bytes.readUInt32BE(20)] : x.json]); }
    await get('get altered', at.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')), ann);
  }
  await step('file gone', 'things.fileGone', { id: text }); await step('file info after', 'things.fileInfo', { id: text }); await step('file gone again', 'things.fileGone', { id: text }); await step('file url after', 'things.fileUrl', { id: text, mode: 'public' });

  // Live queries, through the client library.
  const client = new Client(url); const seen = []; const errors = [];
  const stop = client.watch(fn['data.notes'], {}, { onUpdate: (x) => { if (!x.isLoading) seen.push(clean(x.error ? String(x.error) : x.data)); }, onError: (e) => errors.push(String(e)) });
  const until = async (ok) => { for (let i = 0; i < 100 && !ok(); i++) await sleep(50); };
  await until(() => seen.length > 0); const before = seen.length;
  await call('things.act', { do: 'write' }); await until(() => seen.length > before);
  say('watched', seen.at(-1)); say('watch errors', errors);

  // Scheduled functions.
  const soon = await step('schedule', 'things.later', { ms: 100, text: 'scheduled' }); const never = await step('schedule far', 'things.later', { ms: 3600000, text: 'never' });
  await step('cancel', 'things.cancel', { id: never }); await step('cancel again', 'things.cancel', { id: never }); await step('cancel nonsense', 'things.cancel', { id: 'x' }); await step('schedule in the past', 'things.badLater'); await step('doomed', 'things.doomed');
  await until(() => JSON.stringify(seen.at(-1)).includes('scheduled')); say('watched a job', seen.at(-1)); stop(); client.close(); void soon;
  const job = (j) => ({ ...j, id: 0, jobId: 0, scheduledAt: 0, runAt: 0, nextRunAt: 0, createdAt: 0, updatedAt: 0, startedAt: 0, completedAt: 0, finishedAt: 0 });
  const jobs = await ask('GET', '/api/pbvex/jobs', undefined, admin); say('jobs', [jobs.status, Object.keys(jobs.json).sort(), (jobs.json.jobs ?? jobs.json.items ?? []).map(job).map((j) => JSON.stringify(j)).sort()]);
  say('jobs without a token', await ask('GET', '/api/pbvex/jobs').then((x) => [x.status, x.json]));
  return lines;
}

const [a, b] = await Promise.all([run(urlA), run(urlB)]);
target.close();
let wrong = 0;
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
for (let i = 0; i < Math.max(a.length, b.length); i++) {
  const [x, y] = [JSON.stringify(sorted(a[i]?.[1])), JSON.stringify(sorted(b[i]?.[1]))];
  if (x !== y || a[i]?.[0] !== b[i]?.[0]) { wrong++; if (wrong <= Number(process.env.SHOW ?? 40)) console.log(`${a[i]?.[0]}\n  A ${x?.slice(0, 700)}\n  B ${y?.slice(0, 700)}`); }
}
console.log(`${a.length} steps, ${wrong} differ`);
process.exit(wrong ? 1 : 0);
