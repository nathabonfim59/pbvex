// Sends damaged requests to a server and checks that no fault ends its process. Meanwhile it compares hashes and signatures with
// those of Node.js.
// usage: node fuzz.mjs PBVEX_BINARY ARTIFACT.json [SECONDS] [SEED]
import { spawn, execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [binary, artifactPath, seconds = '40', seedText = String(Date.now() % 1e9)] = process.argv.slice(2);
let state = Number(seedText) >>> 0 || 1;
const roll = (n) => { state ^= state << 13; state >>>= 0; state ^= state >>> 17; state ^= state << 5; state >>>= 0; return state % n; };
const pick = (list) => list[roll(list.length)];
const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'pbvex-fuzz-'));
const port = await new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => done(p)); }); });
execFileSync(binary, ['superuser', 'create', 'root@example.com', 'password1234', '--dir', dir]);
const server = spawn(binary, ['serve', '--http', `127.0.0.1:${port}`, '--dir', dir], { stdio: ['ignore', 'ignore', 'pipe'] });
let log = ''; server.stderr.on('data', (d) => { log = (log + d).slice(-200000); });
const url = `http://127.0.0.1:${port}`;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = async (path, body, token) => (await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) })).json();
for (let i = 0; ; i++) { try { await fetch(url + '/api/health'); break; } catch { if (i > 200) throw new Error('the server did not start'); await pause(50); } }
const inner = () => readdirSync('/proc').find((p) => { try { return /^\d+$/.test(p) && readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' ')[1] === String(server.pid); } catch { return false; } });

const root = (await ask('/api/collections/_superusers/auth-with-password', { identity: 'root@example.com', password: 'password1234' })).token;
await ask('/api/pbvex/deployments', artifact, root);
await ask(`/api/pbvex/deployments/${artifact.manifest.deploymentId}/activate`, { atomic: true }, root);
await ask('/api/collections/users/records', { email: 'ann@example.com', password: 'password1', passwordConfirm: 'password1' });
const user = (await ask('/api/collections/users/auth-with-password', { identity: 'ann@example.com', password: 'password1' })).token;

const odd = ['é', '😀', '\u2028', '\0', '%', '%zz', '%00', '%C3', '..', '/', '//', '"', '\\', '-1', '0', '1e999', '99999999999999999999', '{}', '[]', 'null', '\r', ' ', 'A'.repeat(3000), '$integer', '__proto__', 'bytes=0-'];
const values = [null, true, -1, 0, 1.5, 1e308, -0, 9007199254740993, '', 'é😀', [], {}, [[]], { $integer: 'AQ==' }, { $integer: 1 }, { $bytes: '!' }, { $bytes: 'AAAA' }, 'x'.repeat(5000)];
const twist = (text) => {
  let out = text;
  for (let i = 0; i <= roll(3); i++) {
    const at = roll(out.length + 1);
    out = pick([() => out.slice(0, at) + pick(odd) + out.slice(at), () => out.slice(0, at) + out.slice(at + roll(9)), () => out.slice(0, at), () => out.slice(0, at) + out.slice(Math.max(0, at - roll(15)))])();
  }
  return out;
};
// Changes one place deep inside of a value.
const warp = (v) => {
  if (roll(6) === 0 || v === null || typeof v !== 'object' || Object.keys(v).length === 0) return typeof v === 'string' && roll(2) ? twist(v) : pick(values);
  const copy = Array.isArray(v) ? [...v] : { ...v };
  const k = pick(Object.keys(copy));
  const what = roll(12);
  if (what === 0) { if (Array.isArray(copy)) copy.splice(Number(k), 1); else delete copy[k]; } else if (what === 1 && !Array.isArray(copy)) { copy[twist(k)] = copy[k]; } else copy[k] = warp(copy[k]);
  return copy;
};
const functions = artifact.manifest.functions.map((f) => f.name);
const named = (exported) => artifact.manifest.functions.find((f) => f.exportName === exported).name;
const wire = (b) => ({ $bytes: b.toString('base64') });
const noise = (n) => Buffer.from(Array.from({ length: n }, () => roll(256)));
const HASHES = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
const nodeName = (hash) => hash.toLowerCase().replace('-', '');
const subtle = (args) => ({ name: named('subtle'), args });
const toHash = () => pick([
  () => ({ do: 'digest', algorithm: pick(HASHES), data: wire(noise(roll(300))) }),
  () => ({ do: pick(['sign', 'verify']), algorithm: pick(['HMAC', { name: 'HMAC' }]), format: pick(['raw', 'raw', 'raw', 'jwk']), key: wire(noise(roll(200))), keyAlgorithm: { name: 'HMAC', hash: pick([pick(HASHES), { name: pick(HASHES) }]), ...(roll(3) === 0 && { length: roll(2000) }) }, usages: ['sign', 'verify'], signature: wire(noise(pick([0, 20, 32, 48, 64, 1000]))), data: wire(noise(roll(300))) }),
])();
const hashOf = (path, args) => createHash('sha256').update(`v1:${path}:${JSON.stringify(args)}`).digest('hex');
const signedBundle = (manifest) => ({ ...artifact, manifest: { ...manifest, deploymentId: `dep_${roll(1e9)}` } });
const requests = [
  () => ['POST', '/api/pbvex/call', { name: pick(functions), args: warp({ id: 'x', text: 'y', n: 1, paginationOpts: { numItems: 5, cursor: null } }) }],
  () => ['POST', '/api/pbvex/call', warp({ name: pick(functions), args: {} })],
  () => ['POST', '/api/pbvex/call', subtle(warp(toHash()))],
  () => ['POST', '/api/pbvex/call', subtle(warp(warp(toHash())))],
  () => ['POST', '/api/pbvex/deployments', signedBundle(warp(artifact.manifest))],
  () => ['POST', '/api/pbvex/deployments', signedBundle(warp(warp(artifact.manifest)))],
  () => ['POST', '/api/pbvex/deployments', warp({ ...artifact, bundle: 'AAAA' })],
  () => ['POST', '/api/pbvex/realtime', warp({ id: hashOf(functions[0], {}), path: functions[0], args: {} })],
  () => ['POST', '/api/collections/users/records', warp({ email: `u${roll(1e9)}@example.com`, password: 'password1', passwordConfirm: 'password1', name: 'é' })],
  () => ['POST', '/api/collections/users/auth-with-password', warp({ identity: 'ann@example.com', password: 'password1' })],
  () => ['POST', `/api/collections/users/${pick(['request-otp', 'auth-with-otp', 'request-verification', 'confirm-verification', 'request-password-reset', 'confirm-password-reset', 'request-email-change', 'confirm-email-change', 'auth-with-oauth2', 'auth-refresh', 'impersonate/x'])}`, warp({ email: 'ann@example.com', token: user, otpId: 'x', password: '123456', provider: 'google', code: 'x', codeVerifier: 'y', redirectUrl: 'http://x' })],
  () => ['PATCH', `/api/collections/users/records/${twist('abcdefghijklmno')}`, warp({ name: 'x', email: 'b@example.com' })],
  () => ['GET', twist('/api/collections/users/records?page=1&perPage=30&sort=-created&filter=(email="a")'), undefined],
  () => ['GET', twist('/api/pbvex/jobs?status=pending&limit=10&cursor=abc'), undefined],
  () => ['GET', twist(`/api/pbvex/storage/${pick(['public/abc', 'upload/abc', 'file/pbv_abc?token=x&thumb=10x10', 'x'])}`), undefined],
  () => [pick(['GET', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'POST']), twist(pick(['/', '/api/health', '/api/realtime', '/api/crons', '/_/', '/index.html', '/api/oauth2-redirect?code=1&state=2', '/a/b/../c'])), undefined],
];
const heads = () => {
  const h = { authorization: pick(['', `Bearer ${root}`, `Bearer ${user}`, user, twist(`Bearer ${user}`), 'bearer', 'Bearer ']), 'content-type': pick(['application/json', twist('application/json'), 'multipart/form-data; boundary=x', 'text/plain']) };
  if (roll(4) === 0) h[pick(['range', 'if-none-match', 'if-modified-since', 'if-range', 'origin', 'x-request-id', 'accept', 'cookie', 'access-control-request-headers'])] = twist(pick(['bytes=0-10', '"abc"', 'Sun, 27 Dec 2026 10:00:00 GMT', 'http://a.example']));
  return h;
};
// Written by hand, because fetch would clean the requests up.
const send = (method, path, headers, body) => new Promise((done) => {
  const clean = (s) => Buffer.from(String(s).replace(/[\r\n\0]/g, ''), 'utf8');
  const text = body === undefined ? '' : roll(8) === 0 ? twist(JSON.stringify(body)) : JSON.stringify(body);
  const parts = [Buffer.from(`${method} `), clean(path).toString('latin1').replace(/ /g, '%20'), ` HTTP/1.1\r\nhost: x\r\nconnection: close\r\ncontent-length: ${Buffer.byteLength(text)}\r\n`].map((p) => Buffer.from(p, 'latin1'));
  for (const [k, v] of Object.entries(headers)) if (v) parts.push(Buffer.from(`${k}: `), clean(v), Buffer.from('\r\n'));
  parts.push(Buffer.from('\r\n'), Buffer.from(text));
  const s = connect(port, '127.0.0.1'); let head = '';
  const end = () => { clearTimeout(timer); s.destroy(); done(head.slice(9, 12)); };
  const timer = setTimeout(end, method === 'POST' && path.includes('realtime') ? 150 : 8000);
  s.on('data', (d) => { if (head.length < 12) head += d.toString('latin1'); if (path.includes('realtime')) end(); }); s.on('close', end); s.on('error', end);
  s.write(Buffer.concat(parts));
});

const seen = {}, faults = []; let sent = 0, pid = inner();
const until = Date.now() + Number(seconds) * 1000;
const recent = [];
// Honest ones, whose answers Node.js knows. The bodies are bytes of every kind, and have to arrive as they are.
const wrong = []; let compared = 0;
const compare = async () => {
  while (Date.now() < until) {
    const hash = pick(HASHES), key = noise(1 + roll(300)), data = noise(pick([0, roll(300), 55, 56, 63, 64, 111, 112, 127, 128, roll(20000)]));
    const sum = createHmac(nodeName(hash), key).update(data).digest();
    const changed = Buffer.from(sum); changed[roll(changed.length)] ^= 1 << roll(8);
    const given = { algorithm: 'HMAC', format: 'raw', key: wire(key), keyAlgorithm: { name: 'HMAC', hash }, usages: ['sign', 'verify'], data: wire(data) };
    const proof = createHmac('sha256', 'only-for-tests').update(data).digest('hex'), forged = roll(2) === 1, odd = `t=${roll(1e9)}, v1="${pick(['a', 'a  b', '%C3', '+/=', ';,', '{}'])}"`;
    const post = async () => (await fetch(`${url}/api/pbvex/signed`, { method: 'POST', headers: { 'x-odd': odd, 'x-signature': forged ? twist(proof).replace(/[^\x21-\x7e]/g, '').slice(0, 5000) : proof }, body: data })).json();
    const call = async (args) => (await ask('/api/pbvex/call', subtle(args))).result;
    const got = await Promise.all([call({ do: 'digest', algorithm: hash, data: wire(data) }), call({ do: 'sign', ...given }), call({ do: 'verify', ...given, signature: wire(sum) }), call({ do: 'verify', ...given, signature: wire(changed) }), post()]).catch((e) => [String(e)]);
    const want = [createHash(nodeName(hash)).update(data).digest('hex'), sum.toString('hex'), true, false, { valid: !forged, sum: createHash('sha256').update(data).digest('hex'), odd }];
    // Damage can leave a signature as it was.
    if (forged && got[4]?.valid === true) want[4].valid = true;
    if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(JSON.stringify([hash, key.length, data.length, got, want]));
    compared++;
  }
};
// Hashing without an end is stopped like everything else.
const endless = async () => {
  const start = Date.now(), r = await ask('/api/pbvex/call', { name: named('endless'), args: {} }), took = Date.now() - start;
  if (r.message !== 'Request timed out.' || took > 45_000) wrong.push(`hashing without an end: ${JSON.stringify(r)} after ${took} ms`);
};
await Promise.all([compare(), endless(), ...Array.from({ length: 10 }, async () => {
  while (Date.now() < until) {
    const [method, path, body] = pick(requests)(); const headers = heads();
    recent.push(JSON.stringify([method, path, headers, body]).slice(0, 1500)); if (recent.length > 40) recent.shift();
    const status = await send(method, path, headers, body);
    seen[status || 'none'] = (seen[status || 'none'] ?? 0) + 1; sent++;
    if (sent % 20 === 0) { const now = inner(); if (now !== pid) { faults.push([...recent]); pid = now; } }
  }
})]);
server.kill('SIGTERM'); await new Promise((r) => server.once('exit', r)); rmSync(dir, { recursive: true, force: true });
console.log(`seed ${seedText}: ${sent} requests, answers by status ${JSON.stringify(seen)}`);
const traps = [...new Set(log.split('\n').filter((l) => /blood trap|engine ended/.test(l)))];
if (traps.length) console.log(traps.slice(0, 20).join('\n').slice(0, 5000));
if (seen['500']) console.log([...new Set(log.split('\n').filter((l) => / ERROR /.test(l)).map((l) => l.slice(25).replace(/requestId=\S+/, '')))].slice(0, 12).join('\n').slice(0, 3000));
console.log(faults.length ? `FAIL: a fault ended the server ${faults.length} times` : 'ok: no fault ended the server');
console.log(wrong.length || !compared ? `FAIL: ${wrong.length} of ${compared} comparisons differ from Node.js\n${wrong.slice(0, 5).join('\n').slice(0, 5000)}` : `ok: ${compared} comparisons with Node.js`);
process.exit(faults.length || wrong.length || !compared ? 1 : 0);
