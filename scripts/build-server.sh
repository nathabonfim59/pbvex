#!/usr/bin/env bash
set -euo pipefail

# Builds the release binary of the server, with the dashboard in it, for one platform, named as Node.js names it.
# It takes dashboard/build when that exists, so delete it after changing the dashboard.
# usage: build-server.sh [PLATFORM [OUT]]     PLATFORM: linux-x64 linux-arm64 darwin-arm64 darwin-x64 win32-x64

root="$(cd "$(dirname "$0")/.." && pwd)"
host() {
  case "$(uname -s) $(uname -m)" in
    "Linux x86_64") echo linux-x64 ;;
    "Linux aarch64") echo linux-arm64 ;;
    "Darwin arm64") echo darwin-arm64 ;;
    MINGW*" x86_64" | MSYS*" x86_64") echo win32-x64 ;;
    *) echo "Blood cannot build on $(uname -sm)" >&2; exit 1 ;;
  esac
}
platform="${1:-$(host)}"
name=pbvex
case "$platform" in
  # Static musl binaries run on every distribution: they need no C library at all.
  linux-x64) target=x86_64-unknown-linux-musl ;;
  linux-arm64) target=aarch64-unknown-linux-musl ;;
  darwin-arm64) target=aarch64-apple-darwin ;;
  darwin-x64) target=x86_64-apple-darwin ;;
  win32-x64) target=x86_64-pc-windows-msvc name=pbvex.exe ;;
  *) echo "There is no server for $platform" >&2; exit 1 ;;
esac
out="${2:-$root/bin/$platform/$name}"
mkdir -p "$(dirname "$out")"
out="$(cd "$(dirname "$out")" && pwd)/$(basename "$out")"
command -v cygpath >/dev/null && out="$(cygpath -m "$out")"

# Without this, Blood uses instructions that x86-64 processors have only since 2013 (AVX2), and arm64 ones
# since about 2018.
if [[ "$platform" != darwin-* ]]; then export BLOOD_CPU=generic; fi

flags=()
# Blood 0.0.23 cannot name the failing function in programs for Intel Macs: clang refuses those records.
# Later versions can, so this goes away with the next toolchain.
if [[ "$platform" == darwin-x64 ]]; then flags+=(--strip-blame); fi

# The repository holds a placeholder for the dashboard; a program that is given to others has the real one.
if [[ ! -f "$root/dashboard/build/index.html" ]]; then
  (cd "$root/dashboard" && pnpm install --frozen-lockfile && pnpm build)
fi
trap '"$root/scripts/embed.sh" "$root/server/dashboard"' EXIT
"$root/scripts/embed.sh" "$root/dashboard/build"

cd "$root/server"
blood build --release --target "$target" ${flags[@]+"${flags[@]}"} -o "$out"
echo "$out"
