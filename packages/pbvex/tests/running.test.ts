import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config/config.js';
import { announceDevServer, devServerToken, ignoreDevFiles } from '../src/dev/running.js';

const cliPath = path.resolve(fileURLToPath(import.meta.url), '../../dist/cli/index.js');
const URL_ = 'http://127.0.0.1:8090';
let cwd: string;
let file: string;

beforeEach(() => {
  cwd = mkdtempSync(path.join(tmpdir(), 'pbvex-running-'));
  file = path.join(cwd, '.pbvex/dev/local/server.json');
});
afterEach(() => rmSync(cwd, { recursive: true, force: true }));

function project(url: string) {
  mkdirSync(path.join(cwd, 'pbvex'));
  writeFileSync(path.join(cwd, 'pbvex/pbvex.config.ts'), `export default { targets: { local: { url: '${url}' }, production: { url: '${url}' } } };\n`);
  writeFileSync(path.join(cwd, 'pbvex/schema.ts'), "import { defineSchema, defineTable } from 'pbvex/server';\nimport { v } from 'pbvex/values';\nexport default defineSchema({ notes: defineTable({ body: v.string() }) });\n");
}

describe('the server of a running pbvex dev', () => {
  it('is only for this user and only while the process runs', () => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, 'left by a process that was killed');
    chmodSync(file, 0o644);
    const withdraw = announceDevServer(cwd, URL_, 'secret');
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(devServerToken(cwd, `${URL_}/`)).toBe('secret');
    expect(devServerToken(cwd, 'http://127.0.0.1:8091')).toBeUndefined();
    expect(devServerToken(cwd, 'https://app.example.com')).toBeUndefined();

    const { pid } = spawnSync(process.execPath, ['-e', '']);
    writeFileSync(file, JSON.stringify({ url: URL_, token: 'secret', pid }));
    expect(devServerToken(cwd, URL_)).toBeUndefined();

    withdraw();
    expect(existsSync(file)).toBe(false);
  });

  it('stays out of Git in a project that does not ignore it, and keeps a .gitignore that is there', () => {
    const git = (...args: string[]) => spawnSync('git', args, { cwd, encoding: 'utf8' });
    git('init', '-q');
    writeFileSync(path.join(cwd, '.gitignore'), 'node_modules\n');
    announceDevServer(cwd, URL_, 'secret');
    mkdirSync(path.join(cwd, '.pbvex/dev/local/pb_data'));
    writeFileSync(path.join(cwd, '.pbvex/dev/local/pb_data/pbvex.db'), 'data');
    expect(git('status', '--short', '-uall').stdout).toContain('server.json');

    ignoreDevFiles(cwd);
    expect(git('status', '--short', '-uall').stdout).toBe('?? .gitignore\n');

    const own = path.join(cwd, '.pbvex/dev/.gitignore');
    writeFileSync(own, '*\n!kept\n');
    ignoreDevFiles(cwd);
    expect(readFileSync(own, 'utf8')).toBe('*\n!kept\n');
  });

  it('leaves the file of a later process alone', () => {
    const first = announceDevServer(cwd, URL_, 'first');
    announceDevServer(cwd, URL_, 'second');
    first();
    expect(devServerToken(cwd, URL_)).toBe('second');
  });

  it('comes after --token, and never gives its token to another target', async () => {
    project(URL_);
    announceDevServer(cwd, URL_, 'secret');
    expect((await loadConfig(cwd, {})).token).toBe('secret');
    expect((await loadConfig(cwd, { token: 'given' })).token).toBe('given');
    expect((await loadConfig(cwd, { url: 'http://127.0.0.1:1' })).token).toBeUndefined();
    expect((await loadConfig(cwd, { target: 'production' })).token).toBeUndefined();
  });
});

describe('pbvex migrations create', () => {
  const create = (...args: string[]) => new Promise<{ status: number | null; out: string }>((resolve) => {
    const child = spawn(process.execPath, [cliPath, 'migrations', 'create', 'change', '--table', 'notes', ...args], { cwd, env: { ...process.env, PBVEX_TOKEN: '' } });
    let out = '';
    child.stdout.on('data', (b) => { out += b; });
    child.stderr.on('data', (b) => { out += b; });
    child.once('close', (status) => resolve({ status, out }));
  });

  it('writes nothing when it cannot see the active schema, and says what to do', async () => {
    const answers: [number, unknown][] = [[401, { error: true, code: 'unauthorized', message: 'Unauthorized.', requestId: 'r1' }]];
    const server = createServer((_req, res) => { const [status, body] = answers[0]!; res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body)); });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    project(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    const refused = await create();
    server.close();
    const offline = await create('--target', 'production');
    for (const { status, out } of [refused, offline]) {
      expect(status).toBe(1);
      expect(out).toContain('Cannot see which schema is active');
      expect(out).toContain('--active-artifact FILE');
      expect(out).not.toMatch(/^\s+at /m);
    }
    expect(refused.out).toContain("Run 'pbvex dev'");
    expect(refused.out).toContain('Unauthorized');
    expect(offline.out).toContain('PBVEX_PRODUCTION_TOKEN');
    expect(offline.out).toContain('ECONNREFUSED');
    expect(existsSync(path.join(cwd, 'pbvex/migrations')) ? readdirSync(path.join(cwd, 'pbvex/migrations')) : []).toEqual([]);
  }, 30_000);

  it('asks the server of pbvex dev with its token', async () => {
    const seen: (string | undefined)[] = [];
    const server = createServer((req, res) => { seen.push(req.headers.authorization); res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ deployments: [] })); });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    project(url);
    announceDevServer(cwd, url, 'secret');
    const { out } = await create();
    server.close();
    expect(seen).toEqual(['Bearer secret']);
    // It could ask, and there is nothing: that is said, not hidden.
    expect(out).toContain('No active source table found');
  }, 30_000);
});
