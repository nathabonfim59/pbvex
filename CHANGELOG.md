# Changelog

All notable PBVex changes are recorded here. PBVex uses Semantic Versioning.

## Unreleased

### Added

- `pbvex detach --dir COPY` makes a server of its own out of a copy of another one's data, for example a server for
  tests from a backup. It ends all sessions and signed links, removes waiting jobs, administrators and the client secrets
  for signing in through other sites, and turns schedules off. Without it, sessions of one server are
  good on the other, and both run the same jobs.
- `pbvex crons off` and `pbvex crons on` turn the schedules of an app off and on. The Jobs page of the dashboard does too.

## 2.0.0 - 2026-12-27

The server is now written in Blood and does not contain PocketBase. Applications,
the command line, and the clients stay compatible. The version before this one is
0.7.1, and its data has to be copied. Read `site/docs/upgrading.md` before upgrading.

### Breaking

- A data directory of 0.7.1 or older has to be copied with
  `pbvex-server import OLD_DIR --dir NEW_DIR`.
- The dashboard that `--admin-ui` serves at `/_/` is another one.
- PocketBase migrations, JavaScript hooks, and the APIs
  of PocketBase other than those for accounts are gone.
  `pbvex migrations pocketbase` fails with an explanation, and `pbvex serve` and
  `pbvex dev` warn about files in `pbvex/pocketbaseMigrations`.
- There is no server for Linux on 32-bit ARM, s390x, and ppc64le, nor for Windows on
  ARM. macOS has to be version 15 or later.
- Of the OAuth2 providers, Google, Microsoft, GitHub, Discord, and OpenID Connect
  remain.
- The server listens on IPv4 only and gets no TLS certificates by itself.
- In `@pbvex/server`, the entries of the binary manifest have `os` and `arch` instead
  of `goos`, `goarch` and `goarm`.

### Added

- `pbvex rollback [deploymentId]` undoes the active deployment and activates the one
  before it.
- `pbvex init` also makes `pbvex/tsconfig.json`, and `pbvex typecheck` uses it. It has the types
  of `pbvex/globals`: what functions can use without an import, such as `URL`, `crypto` and
  `console`, and nothing that they lack, such as `fetch` and `process`. Without the file,
  `typecheck` uses the configuration of the project as before, and says so.
- While `pbvex dev` runs, the other commands can use its server without a token.
- `pbvex dev` keeps `.pbvex/dev`, with its data and token, out of Git by itself.
- Functions can check signed webhooks, such as those of GitHub, Stripe and Slack: `crypto.subtle` has
  `digest` with SHA-1, SHA-256, SHA-384 and SHA-512, and `importKey` (`raw`), `sign` and `verify` for
  HMAC. Everything else in it fails with a `NotSupportedError`. The page about webhooks shows how.
- The skills for coding assistants in `skills/` describe this version.
- `runServer` in `@pbvex/server` runs the server in the foreground.
- `ctx.auth.accountExists(tokenIdentifier)` tells a function whether an account still
  exists.
- `confirm-verification` takes the password of the account, and the server's page for the
  link in the email asks for it instead of confirming when it opens.
- Administrators can decide whether people may delete their own account.
- The popup of `authWithOAuth2` starts at a page of the server, and only the browser that
  started a sign-in can finish it.
- The links in emails about accounts work without the dashboard: a small page answers them at `/_/`,
  or the app's own `_/index.html` in the public directory.
- The Linux servers are static programs that need no C library and run on any 64-bit
  processor.

### Fixed

- `pbvex codegen`, `build`, `typecheck`, `dev`, and `deploy` work on a clean checkout
  whose functions import `./_generated/server` or `./_generated/api`, also from
  `crons.ts`. Bundles use references generated from the current sources instead of
  the files that the last codegen left.
- Handlers of component functions get typed arguments, and `defineComponent` accepts a schema
  with tables without a type error.
- `pbvex migrations create` fails when it can't ask the server for the active schema. Before, it
  wrote a migration from nothing.
- Stopping `pbvex serve` or `pbvex-server` with a signal also stops the server.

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
  pages). See "Without the packages" in `site/docs/client.md`.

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
  reserved for reconciliation instead of acknowledging an undercount.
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
  record-deletion credits, denied on-demand thumbnail generation).

- `PBVEX_SMTP_*` server environment variables configure PocketBase's mail
  settings at startup. Only provided variables are applied, so
  dashboard-managed values for absent variables survive restarts, while a
  provided variable wins on boot. The variables have no command-line flags,
  and invalid values or combinations fail startup instead of being ignored.
  See `site/docs/configuration.md` for the variable list and semantics.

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
