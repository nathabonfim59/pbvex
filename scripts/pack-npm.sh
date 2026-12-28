#!/usr/bin/env bash
set -euo pipefail

# Packs the six npm packages with the servers in bin/ into dist/npm, with their checksums.

cd "$(dirname "$0")/.."
node scripts/stage-server-binaries.mjs
pnpm build
rm -rf dist/npm
mkdir -p dist/npm
for package in protocol server pbvex client react svelte; do
  pnpm --dir "packages/$package" pack --pack-destination ../../dist/npm
done
cd dist/npm
for tarball in *.tgz; do
  tar -tzf "$tarball" | grep -x package/LICENSE >/dev/null || { echo "$tarball has no license" >&2; exit 1; }
done
tar -tzf pbvex-server-*.tgz | grep -x package/THIRD-PARTY-NOTICES.md >/dev/null || { echo "The server package has no third-party notices" >&2; exit 1; }
sha256sum ./*.tgz > SHA256SUMS
