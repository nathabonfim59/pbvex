---
name: pbvex-protocol
description: Change what the PBVex packages and the server have to agree on. Covers deployment manifests, validators, wire values, canonical JSON and hashes, ids, error codes, live query messages and their fixtures. Only for work in the PBVex repository.
---

# What the packages and the server agree on

The TypeScript side is `packages/protocol`, used by the command line and the clients. The other side is in `server/src`: `manifest`, `validator`, `json`, `ids`, `order` and `realtime`. Neither trusts the other, so both check everything.

A new field, validator, value, error code or kind of function needs all of these:

1. `packages/protocol`, with valid and invalid cases in its tests and in `fixtures/`
2. The bundler, the generated types and the runtime in `packages/pbvex`
3. The server, and what functions see of it in `server/js/prelude.js`
4. The clients, if they get to see it
5. `conformance/app`, which the tests with a running server upload
6. `site/docs/` and `CHANGELOG.md`

## What must not change by accident

- Unknown keys are refused, and there are limits on depth and size. A manifest that one side accepts and the other refuses is a bug.
- Canonical JSON and hashes: the id of a live query and the hash of a bundle depend on each byte. `fixtures/canonical` and `fixtures/codec` have examples.
- What is stored: manifests of old deployments, ids, cursors, migration checksums and the snapshots of jobs have to work after an update of the server.
- Clients and servers of different versions meet. An older client must work or get a clear error, and a newer one must work with an older server, or say so.

The reasons are in [ADR 001](https://github.com/nathabonfim59/pbvex/blob/master/docs/adr/001-protocol-v1.md) for the protocol and [ADR 002](https://github.com/nathabonfim59/pbvex/blob/master/docs/adr/002-schema-migration-modes.md) for migrations. They were written for the server before 2.0.0, so where they name Go or PocketBase, look at the code.

## Check a change

```sh
pnpm build
pnpm --filter @pbvex/protocol test
pnpm --filter pbvex test
pnpm --filter @pbvex/client test
(cd server && blood check && blood test src)
pnpm docs:api
```

Then the tests with a running server from the skill `pbvex-internals`, above all `fuzz.mjs` and `smoke.sh`.
