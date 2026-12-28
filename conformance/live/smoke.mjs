// Drives a running server over HTTP and prints what it answered, for comparing servers with each other.
// usage: node smoke.mjs URL MANIFEST.json BUNDLE.js ADMIN_EMAIL ADMIN_PASSWORD
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const [url, manifestPath, bundlePath, email, password] = process.argv.slice(2);
const j = (o) => JSON.stringify(o);
async function ask(method, path, body, headers = {}) {
  const res = await fetch(url + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : j(body), signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json, headers: res.headers };
}
const login = await ask('POST', '/api/collections/_superusers/auth-with-password', { identity: email, password });
if (login.status !== 200) { console.log('admin login', login.status, j(login.json)); process.exit(1); }
const admin = { authorization: `Bearer ${login.json.token}` };
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
let bundle = readFileSync(bundlePath);
const upload = { manifest, bundle: bundle.toString('base64'), sha256: createHash('sha256').update(bundle).digest('hex'), size: bundle.length };
const sorted = (v) => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v;
const show = (label, r) => console.log(label, r.status, j(sorted(r.json)).slice(0, 600));
show('anonymous upload', await ask('POST', '/api/pbvex/deployments', upload));
let t = Date.now();
const up = await ask('POST', '/api/pbvex/deployments', upload, admin); show('upload', up); console.error('upload ms', Date.now() - t);
const id = manifest.deploymentId; t = Date.now();
show('activate', await ask('POST', `/api/pbvex/deployments/${id}/activate`, { atomic: true }, admin)); console.error('activate ms', Date.now() - t);
const list = await ask('GET', '/api/pbvex/deployments', undefined, admin); console.log('list', list.status, j(list.json).length > 10);
const mail = `u${Date.now()}@example.com`;
show('bad call', await ask('POST', '/api/pbvex/call', '{"name":"nope","args":{}}'));
show('not json', await ask('POST', '/api/pbvex/call', '{'));
const user = await ask('POST', '/api/collections/users/records', { email: mail, password: 'password1', passwordConfirm: 'password1', name: 'Ann' });
console.log('sign up', user.status, Object.keys(user.json).sort().join());
const session = await ask('POST', '/api/collections/users/auth-with-password', { identity: mail, password: 'password1' });
console.log('sign in', session.status, Object.keys(session.json).sort().join(), Object.keys(session.json.record ?? {}).sort().join());
const me = { authorization: session.json.token };
for (const f of manifest.functions) {
  if (f.type === 'httpAction' || f.visibility !== 'public') continue;
  t = Date.now();
  const r = await ask('POST', '/api/pbvex/call', { name: f.name, args: {} }, me);
  if (r.json?.requestId) delete r.json.requestId;
  show(`call ${f.name}`, r); console.error(f.name, Date.now() - t, 'ms');
}
process.exit(0);
