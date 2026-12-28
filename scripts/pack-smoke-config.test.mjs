import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { createConsumerManifest, createConsumerWorkspace } from './pack-smoke-config.mjs';

test('the CLI declares TypeScript as a runtime dependency', async () => {
  const packageJson = JSON.parse(
    await readFile(new URL('../packages/pbvex/package.json', import.meta.url), 'utf8'),
  );

  assert.ok(packageJson.dependencies.typescript, 'TypeScript must be a runtime dependency');
  assert.equal(packageJson.devDependencies.typescript, undefined);
});

test('the candidate protocol tarball override survives package version bumps', () => {
  const protocol = '/tmp/pbvex-protocol-9.8.7.tgz';
  const server = '/tmp/pbvex-server-9.8.7.tgz';
  const manifest = createConsumerManifest({
    protocol,
    server,
    pbvex: '/tmp/pbvex-9.8.7.tgz',
    client: '/tmp/pbvex-client-9.8.7.tgz',
    react: '/tmp/pbvex-react-9.8.7.tgz',
    svelte: '/tmp/pbvex-svelte-9.8.7.tgz',
  });

  assert.equal(manifest.dependencies['@pbvex/protocol'], `file:${protocol}`);
  const { overrides } = createConsumerWorkspace({ protocol, server });
  assert.deepEqual(overrides, {
    '@pbvex/protocol': `file:${protocol}`,
    '@pbvex/server': `file:${server}`,
  });
  assert.equal(Object.keys(overrides).some((key) => key.includes('@0.1.0')), false);
});
