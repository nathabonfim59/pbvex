# Contributing to PBVex

PBVex is a pnpm TypeScript monorepo with a server written in Blood.
Changes should preserve the shared protocol contract across the authoring SDK,
client SDKs, and backend.

Report security-sensitive issues using the private process in
[the security policy](.github/SECURITY.md), not a public issue or pull request.

## Prerequisites

- Git.
- Node.js 18 or newer. CI and trusted publishing use Node.js 24.17.
- pnpm 11, in the version that the `packageManager` field of the root names. It needs
  Node.js 22 or newer.
- Blood 0.0.23, which `./scripts/blood-toolchain.sh DIR` installs, and Clang 16 or
  newer. On Linux, also the development files of musl (`musl-dev`).

actionlint is only required to check workflows locally.

## Repository layout

- `packages/protocol`: shared wire types, validators, canonical hashing, and
  deployment validation.
- `packages/pbvex`: TypeScript authoring APIs, bundler, code generation, and
  CLI.
- `packages/client`: browser-neutral client and realtime transport.
- `packages/react` and `packages/svelte`: framework adapters.
- `server`: the server, and `vendor` the JavaScript engine in it.
- `dashboard`: the administrators' page at `/_/`.
- `conformance`: applications and tools to test a running server.
- `scripts`: package, tag, release, and binary smoke validation.
- `site`: the landing page and the documentation for users, in `site/docs/`. Like
  `dashboard`, it is a package of its own, with its own lock file.
- `skills`: instructions that teach coding assistants to use PBVex.
- `docs`: the release guide and decision records, for contributors.

## Set up the workspace

From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm build
```

Run the backend during development with:

```bash
cd server
blood run -- serve --http 127.0.0.1:8090
```

The default data directory is `pb_data` in the current directory; it is ignored by
Git.

## Make changes

- Keep protocol validation behavior aligned between TypeScript and Blood.
- Add focused tests for changed behavior and adversarial cases at trust
  boundaries.
- Preserve deterministic artifact, hashing, and code-generation output.
- Do not commit credentials, `pb_data`, `node_modules`, Turbo caches, or local
  build output that is not already tracked.
- Run `pnpm docs:api` and commit the result when an exported TypeScript declaration
  or its comment changes. It writes `site/docs/reference/`.
- Update the pages in `site/docs/` when something changes for users. They are the only
  documentation for them; `docs/` is for contributors. `node site/test/docs.mjs dist/npm`
  runs the commands and code on the pages with the packed packages in `dist/npm`.
- Correct `skills/` too when something in them changes. They link to the pages instead of
  repeating them.

## Verify TypeScript changes

From the repository root:

```bash
pnpm lint
pnpm build
pnpm test
pnpm pack:smoke
git diff --check
```

`pnpm pack:smoke` builds the server and all six published packages, installs their
tarballs in a clean consumer, checks their types, and creates, deploys, and uses an
application with them.

## Verify server changes

```bash
cd server
blood check
blood test src
cd ..
node scripts/blood-lint.mjs
./scripts/build-server.sh linux-x64     # with the dashboard
node scripts/app-smoke.mjs packages/pbvex/dist/cli/index.js bin/linux-x64/pbvex
PBVEX_REPO=$PWD conformance/live/smoke.sh --binary $PWD/bin/linux-x64/pbvex
```

`blood-lint.mjs` fails only on findings that `scripts/blood-lint.json` does not list.
Fix new ones; `--update` accepts them, and removes the ones that are gone.

## Verify release changes

Run actionlint against `.github/workflows` when workflow files change, and
`VALIDATE_TAG_TEST=1 ./scripts/validate-tag.sh`. In a private repository, a pull
request builds only for Linux x64 unless it has the label `all-platforms`. See the
[release guide](docs/releasing.md).

## Pull requests

Keep commits focused and explain behavioral or protocol compatibility impacts.
In the pull request, list the verification commands run and any checks that
could not be run locally. Do not mix unrelated generated output or refactors
into a functional change.
