import { afterEach, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cliPath = path.resolve(fileURLToPath(import.meta.url), '../../dist/cli/index.js');
const NOW = '2026-01-01T00:00:00Z';

describe('pbvex rollback', () => {
  let server: Server | undefined;
  let cwd = '';
  afterEach(async () => {
    server?.close();
    await rm(cwd, { recursive: true, force: true });
  });

  async function run(answer: (method: string, url: string) => [number, unknown], ...args: string[]) {
    const requests: string[] = [];
    server = createServer((req, res) => {
      requests.push(`${req.method} ${req.url} ${req.headers.authorization}`);
      const [status, body] = answer(req.method!, req.url!);
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    });
    await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    cwd = await mkdtemp(path.join(tmpdir(), 'pbvex-rollback-'));
    await mkdir(path.join(cwd, 'pbvex'));
    await writeFile(path.join(cwd, 'pbvex/pbvex.config.ts'), `export default { targets: { local: { url: '${url}' } } };\n`);
    const out = await new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
      execFile(process.execPath, [cliPath, 'rollback', '--token', 'secret', ...args], { cwd }, (error, stdout, stderr) =>
        resolve({ code: error ? Number(error.code) : 0, stdout, stderr }));
    });
    return { ...out, requests };
  }

  it('rolls back the given deployment and names the restored one', async () => {
    const out = await run(() => [200, { deploymentId: 'dep_2', rolledBackAt: NOW, restoredDeploymentId: 'dep_1' }], 'dep_2');
    expect(out).toMatchObject({ code: 0, requests: ['POST /api/pbvex/deployments/dep_2/rollback Bearer secret'] });
    expect(out.stdout).toContain('Active deployment: dep_1');
  }, 30_000);

  it('asks which deployment is active when none is given', async () => {
    const out = await run(() => [200, { deployments: [] }]);
    expect(out).toMatchObject({ code: 1, requests: ['GET /api/pbvex/deployments Bearer secret'] });
    expect(out.stderr).toContain('there is no active deployment');
  }, 30_000);

  it('reports what the server refuses', async () => {
    const out = await run(() => [400, { error: true, code: 'activation_failed', message: 'only the active deployment can be rolled back' }], 'dep_1');
    expect(out.code).toBe(1);
    expect(out.stderr).toContain('only the active deployment can be rolled back');
  }, 30_000);
});
