#!/usr/bin/env bash
set -euo pipefail

# Packs the servers in bin/ into release archives in dist/release, with checksums.txt, and checks them.
# usage: release-archives.sh VERSION

version="${1:?usage: release-archives.sh VERSION}"
cd "$(dirname "$0")/.."
out="$PWD/dist/release"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# Modes in the archives don't depend on who makes them.
umask 022
rm -rf "$out"
mkdir -p "$out"

# platform, name in the archive, what `file` says about the binary
while IFS='|' read -r platform name format; do
  binary=pbvex
  [[ "$platform" == win32-* ]] && binary=pbvex.exe
  file -b "bin/$platform/$binary" | grep -Eq "$format" || {
    echo "bin/$platform/$binary is not a $platform program: $(file -b "bin/$platform/$binary")" >&2
    exit 1
  }
  dir="$work/$platform"
  mkdir -p "$dir/docs"
  install -m 0755 "bin/$platform/$binary" "$dir/$binary"
  cp LICENSE packages/server/THIRD-PARTY-NOTICES.md "$dir/"
  cp -r --no-preserve=mode site/docs/. "$dir/docs/"
  # The files have other places here than in the repository.
  for page in README.md CHANGELOG.md; do
    sed -E 's#([(`])site/docs#\1docs#g; s#\(packages/server/(THIRD-PARTY-NOTICES.md)\)#(\1)#g; s#\[CONTRIBUTING.md\]\(CONTRIBUTING.md\)#CONTRIBUTING.md in the source#g' "$page" > "$dir/$page"
  done
  node --input-type=module - "$dir" <<'LINKS'
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const dir = process.argv[2];
const dead = globSync('**/*.md', { cwd: dir }).flatMap((page) =>
  [...readFileSync(join(dir, page), 'utf8').replace(/```[^]*?```/g, '').matchAll(/\]\(([^)#\s]+)[^)\s]*\)/g)].map((m) => m[1])
    .filter((to) => !/^[a-z]+:/.test(to) && !existsSync(join(dir, dirname(page), to))).map((to) => `${page} links to ${to}, which is not in the archive`));
if (dead.length > 0) { console.error(dead.join('\n')); process.exit(1); }
LINKS
  archive="pbvex_${version}_${name}"
  # Equal inputs give equal archives.
  find "$dir" -exec touch -d "@${SOURCE_DATE_EPOCH:-0}" {} +
  if [[ "$platform" == win32-* ]]; then
    (cd "$dir" && TZ=UTC zip -qrX "$out/$archive.zip" .)
  else
    tar --sort=name --owner=0 --group=0 --numeric-owner -C "$dir" -cf - . | gzip -n > "$out/$archive.tar.gz"
  fi
done <<'ARCHIVES'
linux-x64|linux_amd64|ELF 64-bit.*x86-64.*statically linked
linux-arm64|linux_arm64|ELF 64-bit.*aarch64.*statically linked
darwin-arm64|darwin_arm64|Mach-O 64-bit.*arm64
darwin-x64|darwin_amd64|Mach-O 64-bit.*x86_64
win32-x64|windows_amd64|PE32\+.*x86-64
ARCHIVES

(cd "$out" && sha256sum pbvex_* > checksums.txt && cat checksums.txt)

# The archive for this computer has to work.
mkdir "$work/try"
tar -xzf "$out/pbvex_${version}_linux_amd64.tar.gz" -C "$work/try"
"$work/try/pbvex" --version | grep -F "$version"
