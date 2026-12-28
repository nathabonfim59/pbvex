# Testing

Try your functions against a real server that is thrown away afterwards.

There is no imitation of the server. A real one starts in a fraction of a second, so a test can have its own, with an empty directory:

```ts test/messages.test.ts
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const url = 'http://127.0.0.1:8099';
const dir = mkdtempSync(join(tmpdir(), 'chat-test-'));
const token = 'only-for-this-test';
const client = new Client(url);

const server = spawn(
  'node_modules/.bin/pbvex-server', ['serve', '--http', '127.0.0.1:8099', '--dir', dir],
  { env: { ...process.env, PBVEX_DEV_DEPLOY_TOKEN: token }, stdio: 'ignore' },
);

before(async () => {
  while (!(await fetch(`${url}/api/health`).then((r) => r.ok, () => false))) await setTimeout(50);
  execFileSync('npx', ['pbvex', 'deploy', '--url', url, '--token', token]);
}, { timeout: 30_000 });

after(async () => {
  server.kill();
  if (server.exitCode === null) await new Promise((done) => server.once('exit', done));
  rmSync(dir, { recursive: true });
});

test('a message arrives in its channel', async () => {
  await client.mutation(api.messages.send, { channel: 'a', body: 'one' });
  const [message] = await client.query(api.messages.list, { channel: 'a' });
  assert.match(message!, /one/);
  assert.deepEqual(await client.query(api.messages.list, { channel: 'b' }), []);
});
```

```sh
node --test test/*.test.ts
```

```text output
pass 1
```

Start the server like this and not with `npx`, which wouldn't pass `kill` on: the server would stay.

`PBVEX_DEV_DEPLOY_TOKEN` lets you upload without an administrator. It only works for a server that listens on your own machine.

## Without a server

These need no server, so they are good for every commit:

```sh
npx pbvex typecheck
npx pbvex build --check
```

The first checks the types, and the second whether the server could run the code: its imports, the schema and the schedules.

Code that doesn't need `ctx` can be in files of its own, and tested like any other TypeScript. Files in `pbvex/` whose name ends in `.test.ts` aren't uploaded.
