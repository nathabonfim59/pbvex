import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmod, mkdtemp, mkdir, cp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { resolveServerBinary } from '../dist/index.js';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

async function temporary(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'pbvex-server-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('supports an explicit server binary override', async (t) => {
  const dir = await temporary(t);
  const binary = path.join(dir, process.platform === 'win32' ? 'pbvex.exe' : 'pbvex');
  await writeFile(binary, 'test');
  if (process.platform !== 'win32') await chmod(binary, 0o755);
  assert.equal(resolveServerBinary({ env: { PBVEX_SERVER_BINARY: binary } }), binary);
});

test('explains what to do on a platform without a server', async (t) => {
  const dir = await temporary(t);
  await cp(path.join(packageRoot, 'dist'), path.join(dir, 'dist'), { recursive: true });
  await writeFile(path.join(dir, 'package.json'), '{"type":"module"}');
  await mkdir(path.join(dir, 'bin/linux-x64'), { recursive: true });
  await writeFile(path.join(dir, 'bin/linux-x64/pbvex'), 'test');
  await writeFile(path.join(dir, 'bin/manifest.json'), JSON.stringify({ version: 1, binaries: { 'linux-x64': { file: 'linux-x64/pbvex' } } }));
  const packed = await import(pathToFileURL(path.join(dir, 'dist/index.js')).href);

  assert.equal(packed.resolveServerBinary({ platform: 'linux', arch: 'x64', env: {} }), path.join(dir, 'bin/linux-x64/pbvex'));
  assert.throws(() => packed.resolveServerBinary({ platform: 'linux', arch: 's390x', env: {} }),
    /does not run on linux-s390x\. It is available for: linux-x64\. The last version for this platform is 0\.7\.1.*--no-backend/);
  assert.throws(() => packed.resolveServerBinary({ platform: 'freebsd', arch: 'x64', env: {} }), (error) => !error.message.includes('0.7.1'));
});

test('stops the server when the launcher is asked to stop', { skip: process.platform === 'win32' }, async (t) => {
  const dir = await temporary(t);
  const binary = path.join(dir, 'pbvex');
  await writeFile(binary, `#!/bin/sh\ntrap 'echo stopped > "$0.stopped"; exit 7' TERM\necho ready\nwhile :; do sleep 0.05; done\n`);
  await chmod(binary, 0o755);
  const launcher = spawn(process.execPath, [path.join(packageRoot, 'dist/cli.js'), 'serve'], {
    env: { ...process.env, PBVEX_SERVER_BINARY: binary },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve) => launcher.stdout.once('data', resolve));
  launcher.kill('SIGTERM');
  const code = await new Promise((resolve) => launcher.once('exit', resolve));
  assert.equal(code, 7);
  assert.ok(existsSync(`${binary}.stopped`));
  assert.equal(await readFile(`${binary}.stopped`, 'utf8'), 'stopped\n');
});
