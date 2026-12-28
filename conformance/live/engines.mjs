// Breaks engines while they work, and checks that the server and everybody else's calls go on.
// usage: node engines.mjs PBVEX_BINARY ARTIFACT.json
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [binary, artifactPath] = process.argv.slice(2);
const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'pbvex-engines-'));
const port = await new Promise((done) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => done(p)); }); });
execFileSync(binary, ['superuser', 'create', 'root@example.com', 'password1234', '--dir', dir]);
const server = spawn(binary, ['serve', '--http', `127.0.0.1:${port}`, '--dir', dir], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, SECRET_OF_THE_SERVER: 'x' } });
let log = '', ended = false;
server.stdout.on('data', (d) => { log += d; });
server.stderr.on('data', (d) => { log += d; });
server.on('exit', () => { ended = true; });
let failures = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) failures++; };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const url = `http://127.0.0.1:${port}`;
async function ask(path, body, token) {
  const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
}
// Processes as [id, parent]. Works on Linux and macOS; Windows has neither ps nor these signals.
const processes = () => execFileSync('ps', ['-A', '-o', 'pid=,ppid=,stat='], { encoding: 'utf8' }).trim().split('\n').map((l) => l.trim().split(/\s+/)).filter(([, , stat]) => !stat.startsWith('Z')).map(([id, parent]) => [Number(id), Number(parent)]);
const children = (parent) => processes().filter(([, p]) => p === parent).map(([id]) => id);
const exists = (id) => processes().some(([p]) => p === id);
// The process that was started only watches over the server.
const inner = () => children(server.pid)[0];
const engines = () => (inner() ? children(inner()) : []);

for (let i = 0; ; i++) { try { await fetch(url + '/api/health'); break; } catch { if (i > 200) throw new Error(`the server did not start: ${log}`); await pause(50); } }
const { token } = (await ask('/api/collections/_superusers/auth-with-password', { identity: 'root@example.com', password: 'password1234' })).json;
check((await ask('/api/pbvex/deployments', artifact, token)).status === 201, 'the app is uploaded');
check((await ask(`/api/pbvex/deployments/${artifact.manifest.deploymentId}/activate`, { atomic: true }, token)).status === 200, 'the app is activated');
const query = artifact.manifest.functions.find((f) => f.type === 'query' && f.visibility === 'public' && f.exportName === 'all') ?? artifact.manifest.functions.find((f) => f.type === 'query' && f.visibility === 'public');
const call = () => ask('/api/pbvex/call', { name: query.name, args: {} });
check((await call()).status === 200, 'a call works');
check(engines().length > 0, 'JavaScript runs outside of the server');
check(engines().every((p) => { try { return readFileSync(`/proc/${p}/environ`, 'utf8') === ''; } catch { return true; } }), 'engines get no environment');

const first = inner();
const seen = {}; let dropped = 0, broken = 0;
const until = Date.now() + 10000;
const callers = Array.from({ length: 12 }, async () => {
  while (Date.now() < until) { try { const r = await call(); seen[r.status] = (seen[r.status] ?? 0) + 1; } catch { dropped++; } }
});
const breaker = (async () => {
  while (Date.now() < until) {
    const list = engines();
    if (list.length) { try { process.kill(list[Math.floor(Math.random() * list.length)], ['SIGSEGV', 'SIGKILL', 'SIGTERM'][broken % 3]); broken++; } catch {} }
    await pause(60);
  }
})();
await Promise.all([...callers, breaker]);
console.log(`     ${broken} engines broken; answers by status: ${JSON.stringify(seen)}`);
check(!ended && inner() === first, 'the server is still the same process');
check(dropped === 0, 'no connection was dropped');
// How many calls fit in depends on the computer; here it only matters that far more work than engines break.
check((seen[200] ?? 0) > 5 * broken, 'calls went on');
check(Object.entries(seen).every(([s, n]) => s === '200' || n <= broken), 'at most one call failed for each broken engine');
check(log.includes('engine ended unexpectedly'), 'the log says so');
check((await Promise.all(Array.from({ length: 20 }, call))).every((r) => r.status === 200), 'everything works afterwards');

if (existsSync('/proc/self/oom_score_adj')) {
  await call();
  const wish = (p) => Number(readFileSync(`/proc/${p}/oom_score_adj`, 'utf8'));
  check(engines().length > 0 && engines().every((p) => wish(p) === 1000) && wish(inner()) < 1000, 'when memory runs out, an engine ends and not the server');
}

// A fault in the server itself.
process.kill(inner(), 'SIGSEGV');
const down = Date.now(); let back = false;
while (!back && Date.now() - down < 10000) { try { back = (await call()).status === 200; } catch { await pause(10); } }
check(back && inner() !== first, `the server is back ${Date.now() - down} ms after a fault of its own`);
await Promise.all(Array.from({ length: 20 }, call));
const left = [inner(), ...engines()];
check(left.length <= 49, `${left.length - 1} engines are kept`);
server.kill('SIGTERM');
for (let i = 0; i < 100 && !ended; i++) await pause(50);
check(ended && server.exitCode === 0, 'the server stops when told to');
await pause(300);
check(left.every((p) => !exists(p)), 'no process is left behind');
if (!ended) server.kill('SIGKILL');

// Nothing keeps the port when the watching process is killed.
const second = spawn(binary, ['serve', '--http', `127.0.0.1:${port}`, '--dir', dir], { stdio: 'ignore' });
let up = false;
for (let i = 0; i < 100 && !up; i++) { try { up = (await fetch(url + '/api/health')).ok; } catch { await pause(50); } }
const orphan = children(second.pid)[0];
second.kill('SIGKILL');
for (let i = 0; i < 100 && exists(orphan); i++) await pause(50);
check(up && !exists(orphan), 'the server stops when the process that watches it is killed');
rmSync(dir, { recursive: true, force: true });
if (failures) { console.log(log.slice(-2000)); process.exit(1); }
