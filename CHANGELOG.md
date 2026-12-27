# Changelog

All notable PBVex changes are recorded here. PBVex uses Semantic Versioning.
The PocketBase project has its own release history; inherited PocketBase
entries are intentionally not duplicated in this changelog.

## Unreleased

### Fixed

- `ctx.db.query(table).fullTableScan()` works. It was typed and documented,
  but calling it failed because the server had no such method.
- `div` in a filter always divides in floating point. Whole numbers were
  divided as integers, so `q.div(q.field('n'), 2)` was 2 for 5. `mod` gives
  what `%` gives in JavaScript, also for negative numbers with a fraction.
- A path under `/api/pbvex` that belongs to the platform but has no route, such
  as `GET /api/pbvex/call` or a public file URL without `/blob.bin`, answers
  404 with an error body. It answered an empty 200.
- Live queries work from a page at another address than the server. The client
  sends `Cache-Control`, which the CORS answer didn't allow, so browsers
  refused the request.

## 0.7.1 - 2026-10-03

### Fixed

- A live query that is unwatched and watched again with the same arguments
  in the same task (for example when a client-side route change unmounts
  one component and mounts another with the same query) no longer stays
  loading forever. The client now asks the server to restart the
  subscription so it sends the current result.

## 0.7.0 - 2026-10-03

### Breaking

- `@pbvex/client` carries every live query over one realtime session stream
  (`POST /api/pbvex/realtime/session`) and no longer opens a connection per
  query. It requires a server with realtime sessions: against a 0.6.0 or
  older server, watches fail with `Realtime connection failed: HTTP 404`.
  Upgrade the server before or together with the client. Servers still
  accept older clients.
- The `maxReconnects`, `initialReconnectDelayMs` and `maxReconnectDelayMs`
  fields of `WatchOptions` are deprecated and ignored, because every query
  shares the session's reconnect policy. Set them on
  `FetchRealtimeTransport` instead.

### Added

- `pbvex init` adds a `"#pbvex/*": "./pbvex/*.ts"` subpath import to
  `package.json`, so application code imports generated references as
  `#pbvex/_generated/api` instead of a relative path. The bare
  `pbvex/_generated/api` specifier resolves to the npm package and fails at
  bundle time. The Svelte guides use a `$pbvex` alias configured in
  `vite.config.ts` instead.

### Fixed

- A page watching more than about six queries no longer stalls every other
  request to the server. Browsers allow about six HTTP/1.1 connections per
  origin, and each live query used to hold one. The client now multiplexes
  them over one session stream.
- After the realtime session exhausted its reconnect attempts, a later
  `watch` never connected. It now opens a new session.

### Changed

- `POST /api/pbvex/realtime` and its GET form are documented as single-query
  streams for clients without the SDK (curl, scripts, devices, `EventSource`
  pages). See "Advanced: single-query streams without the SDK" in
  `docs/guides/client/realtime.md`.

## 0.6.0 - 2026-09-27

### Added

- Experimental public `backend/hosting/storagequota` storage byte quota
  protocol riding the same Unix-socket transport, trust model and bootstrap
  as the hosting policy protocol, with a bounded in-memory reference
  service. Hosting-enabled deployments enforce storage quotas by default:
  the provider must serve the `/v1/storage/` routes and list the
  `storage.reserve` handshake capability on the shared socket (startup
  fails otherwise, and there is no separate flag), PBVex uploads, lazy
  image variants and native record files reserve exact or worst-case bytes
  before any write and settle after the commit through one shared client
  and in-flight budget, deletions credit only verified removals, native
  record deletion keeps usage reserved for reconciliation, native
  thumbnail requests are denied outright — cached variants included,
  because upstream falls back to an unreserved generation whenever a
  cached object is missing at serve time — and backup
  creation is denied because archive bytes cannot be reserved.
  Standalone deployments are unchanged. Providers reject settlements above
  a reservation as conflicts and keep the reservation and its usage
  reserved for reconciliation instead of acknowledging an undercount. See
  `docs/hosting-storage-quotas.md` for the wire contract and gaps.
- Experimental public `backend/hosting` Unix-socket policy/admission/event
  protocol, bounded reference service and explicit hosting bootstrap flags.
  Enabled mode adds dynamic settings/backup-download gates, denies restores
  and custom PocketBase host JS outright, and (with the storage byte quota
  protocol above) enforces byte reservations on every storage write.
  Runtime execution admission/reporting,
  instance-wide concurrency controls and per-name component environment gates
  are integrated. Durable telemetry, dynamic managed-secret rotation and
  provider reconciliation sweeps remain integration gaps; native record
  uploads are quota-covered with documented limitations (asynchronous
  record-deletion credits, denied on-demand thumbnail generation). See
  `docs/hosting-policy-protocol.md` for the exact scope.

- `PBVEX_SMTP_*` server environment variables configure PocketBase's mail
  settings at startup. Only provided variables are applied, so
  dashboard-managed values for absent variables survive restarts, while a
  provided variable wins on boot. The variables have no command-line flags,
  and invalid values or combinations fail startup instead of being ignored.
  See `docs/self-hosting.md` for the variable list and semantics.

### Changed

- The backend now builds on PocketBase v0.40.4. Upstream request logs are
  written asynchronously in batches, fixing a potential log-batching
  deadlock.
- The `pbvex` CLI bundles deployments with esbuild 0.28. Class fields are now
  lowered with standard define semantics for the `es2020` target, so the
  first deploy of an unchanged application after upgrading produces a new
  bundle hash and deployment ID. Application behavior is otherwise unchanged.

### Fixed

- Realtime subscriptions are registered before the `subscribe` event is sent.
  A mutation made immediately after a client observed `subscribe` could
  previously be missed, leaving the subscription on stale data until the next
  change. The `subscribe` event remains the first event on every stream.

## 0.5.1 - 2026-09-01

> Supersedes the unpublished 0.5.0, whose release tag was accidentally created
> from the repository's inherited PocketBase history. No 0.5.0 artifacts were
> ever published to npm or GitHub Releases.

### Changed

- The `pbvex` CLI now validates `pbvex.config.ts` with Zod 4. Invalid config
  errors are reported as readable, path-annotated messages (for example
  `✖ Invalid URL → at targets.local.url`) instead of a raw JSON issue dump.
- The backend now builds on PocketBase v0.40 (Go 1.27, `encoding/json` v2).
  Invalid `pbvex` CLI invocations now exit with a non-zero status code, so
  scripts that chain commands with `&&` stop at the first failure. Server
  responses also include `Cross-Origin-Opener-Policy: same-origin` in the
  default security headers.

### Fixed

- Error envelopes preserve explicit `null` error data from handlers as
  `"data": null`. The new JSON serializer otherwise dropped the `data` field,
  breaking the distinction between absent and explicit-null error data.

## 0.4.2 - 2026-07-19

### Added

- Object validators now support immutable `extend`, `pick`, `omit`, and
  `partial` composition with precise input and output inference.
- Schema-bound table references now expose a complete, schema-derived
  `documentValidator` with precisely typed `_id` and `_creationTime` fields.
- `paginationResultValidator(itemValidator)` now provides the canonical closed
  validator for pagination results with precise item input and output types.

### Changed

- Direct TypeScript `v.object(shape).validate(value)` calls now reject unknown
  fields instead of silently stripping them, matching deployed constrained-object
  validation.

## 0.4.0 - 2026-07-18

### Added

- `@pbvex/server` now publishes the complete GoReleaser backend binary matrix
  for npm installations. The `pbvex` CLI depends on it and exposes
  `pbvex serve`.
- `pbvex dev` now starts a persistent project-local backend for loopback local
  targets, authorizes deployment with a scoped development token, performs the
  initial deployment, and watches for TypeScript application changes.
- `pbvex init` adds namespaced development, serving, deployment, and typecheck
  scripts by default, with an interactive default-yes prompt and
  `--no-scripts` opt-out.
- The server now gates the bundled PocketBase dashboard behind
  `serve --admin-ui`. Managed `pbvex dev` enables it by default and supports
  `--no-admin-ui`.
- Storage metadata now exposes the authenticated upload-URL issuer as
  `createdBy` for explicit application ownership checks.
- The repository now ships focused agent skills for application backends,
  PBVex internals, protocol work, authentication, realtime, and storage.

### Fixed

- Development watch deployments no longer report success after a deployment
  request fails.

## 0.3.4 - 2026-07-18

### Added

- `ctx.storage.getUrl(id, { mode: 'capability' })` now creates short-lived
  bearer URLs for native media elements, links, and other clients that cannot
  attach an authorization header. Identity binding remains the default.
- `ctx.storage.getUrl(id, { mode: 'public' })` creates stable, queryless bearer
  URLs with browser and CDN cache headers for intentionally public immutable
  assets.
- `v.image({ thumbs, mimeTypes })` adds schema-bound image uploads, trusted file
  metadata, and lazy PocketBase-compatible `?thumb=...` variants for local and
  S3 storage.

## 0.1.1 - 2026-07-15

### Fixed

- Global `pbvex` installations now include TypeScript, which the CLI uses at
  runtime to load configuration and bundle projects.

## 0.1.0

### Added

- Convex-shaped TypeScript authoring, schemas, validators, deterministic code
  generation, and CLI deployment workflow.
- Typed database queries and mutations with opaque IDs, indexes, pagination,
  and schema migration.
- Realtime query subscriptions with bounded reconnect and React/Svelte
  adapters.
- Durable scheduled functions, file storage, application authentication,
  nested actions, HTTP actions, and typed components.
- Publishable `pbvex`, `@pbvex/protocol`, `@pbvex/client`,
  `@pbvex/react`, and `@pbvex/svelte` packages.
- Single-binary GoReleaser archives with checksums, build attestations, and
  no-Node runtime validation.
- Tokenless npm trusted publishing with provenance and protected tag releases.

### Changed

- The Go module is `github.com/nathabonfim59/pbvex/backend`; PocketBase is used
  as a framework dependency rather than as the repository module.

### Compatibility

- Protocol v1 is single-node. Deployed functions run in Goja and cannot import
  Node built-ins or arbitrary npm packages.
