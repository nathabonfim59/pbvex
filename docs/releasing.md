# Releasing PBVex

One version tag publishes six npm packages and a GitHub release:

| Artifact | Purpose |
| --- | --- |
| `pbvex` | Command line and server-authoring API |
| `@pbvex/server` | The server for every supported platform, and the `pbvex-server` launcher |
| `@pbvex/protocol` | Shared wire protocol |
| `@pbvex/client` | Browser-neutral client |
| `@pbvex/react` | React bindings |
| `@pbvex/svelte` | Svelte bindings |
| GitHub release archives | The server alone, for Linux, macOS, and Windows |

## The publish switch

Nothing is published unless both hold:

1. The repository is public. npm provenance needs that.
2. The repository variable `PUBLISH_CHANNEL` allows the tag:

| `PUBLISH_CHANNEL` | Published |
| --- | --- |
| not set, or anything else | nothing |
| `next` | prereleases, such as `v2.1.0-rc.1`, with the npm tag `next` |
| `latest` | every version; those without a suffix become npm's `latest` |

Otherwise a tag only starts a job that says why nothing happened. Set the variable
under **Settings > Secrets and variables > Actions > Variables**, or with
`gh variable set PUBLISH_CHANNEL --body next`, and delete it to stop publishing.

A tag must also equal the version in all manifests, in `server/main.blood`, and in a
section of `CHANGELOG.md`. `validate-npm-release.mjs` refuses every version before
2.0.0, and both workflows test before publishing that strangers can't administer the server.

## One-time setup

The packages on npm trust the workflow of this repository. Check once that it is still so.

1. For each of the six packages, open its settings on npmjs.com and set the
   **GitHub Actions trusted publisher**:

   | Setting | Value |
   | --- | --- |
   | Organization or user | `nathabonfim59` |
   | Repository | `pbvex` |
   | Workflow filename | `npm-publish.yaml` |
   | Environment | `npm` |
   | Allowed action | `npm publish` |

   All are case-sensitive. If the repository is renamed, change them again, and
   the `repository` in every package manifest, which has to name the repository that
   publishes. A package whose publisher is changed can no longer be published from the
   earlier repository.
2. Under **Settings > Actions > General**, set the default `GITHUB_TOKEN` permission
   to read-only, require approval for workflows from fork pull requests, and require
   actions to be pinned to a full-length commit SHA.
3. Create the environments `npm` and `github-release`. Allow only tags matching
   `v*.*.*` and add a required reviewer. They need no secrets.
4. Add a tag ruleset for `v*.*.*` that lets only maintainers create, change, and
   delete tags.
5. Protect `master`: require pull requests, review by CODEOWNERS, and the `CI` checks.
6. Under **Settings > Pages**, set the source to GitHub Actions.
7. Set `PUBLISH_CHANNEL` to `next`.

The workflows do not use `pull_request_target`. The job that publishes to npm does not
check out or run repository code: it receives the tarballs that jobs without
permissions made, verifies their checksums, and only then receives an identity through
the environment `npm`. No workflow uses an npm token.

## Prepare a release

1. Set the version in `package.json`, in the six package manifests and the
   `workspace:` dependencies between them, and in `server/main.blood`. Run
   `pnpm install` to update the lock file, then:

   ```bash
   node scripts/validate-npm-release.mjs 2.1.0
   ```
2. Describe the version in `CHANGELOG.md`. The release notes are taken from there.
3. Open a pull request with the label `all-platforms`. This builds the server for every
   platform, runs an application on each, packs everything, and tries publishing
   without doing it.
4. Merge it, then tag that commit and push only the tag:

   ```bash
   git tag -s v2.1.0 -m 'PBVex v2.1.0'
   git push origin v2.1.0
   ```
5. Approve the environments `npm` and `github-release` when the workflows ask.

Do not move or reuse a tag. If publishing stops halfway, see which versions npm
already has, fix the cause, and release a new version: npm never accepts the same one
twice.

## Verify a release

```bash
sha256sum --check --ignore-missing checksums.txt
gh attestation verify pbvex_2.1.0_linux_amd64.tar.gz --repo nathabonfim59/pbvex
npm view pbvex dist-tags
npx --yes pbvex@2.1.0 --version
```

`latest` must still name the last stable version after a prerelease. Every npm page
shows the provenance of its version.

## Platforms

`scripts/server-platforms.mjs`, `scripts/build-server.sh`, and
`.github/workflows/server-binaries.yaml` list the platforms. The Linux servers are
static and linked with musl, for the oldest processors of their architecture. Blood
only cross-compiles for Intel Macs, so that server is built on Apple silicon and tried
on an Intel runner.
