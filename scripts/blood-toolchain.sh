#!/usr/bin/env bash
set -euo pipefail

# Installs the Blood toolchain that workspace.blood pins into DIR, after checking the archive against the
# checksum below. Prints the directory to put on PATH.
# usage: blood-toolchain.sh DIR

VERSION=0.0.23
dir="${1:?usage: blood-toolchain.sh DIR}"
root="$(cd "$(dirname "$0")/.." && pwd)"

if ! grep -qF "toolchain: \"$VERSION\"" "$root/workspace.blood"; then
  echo "workspace.blood pins another toolchain than $VERSION; update the version and checksums in $0" >&2
  exit 1
fi

case "$(uname -s) $(uname -m)" in
  "Linux x86_64") archive="blood-$VERSION-linux-x86_64.tar.gz" sum=22bc7b4896607dfc0d69dab91db54416b94367b81646e77d12054f682866ec9a ;;
  "Linux aarch64") archive="blood-$VERSION-linux-arm64.tar.gz" sum=d91624e00ac7560d213b17b6e0e44bd147710971a15a4fbd6985bf6efb506d7e ;;
  "Darwin arm64") archive="blood-$VERSION-macos-arm64.tar.gz" sum=f211878a859e2c230a952092a10b07979783afc18d68ab321f4ea927c3e34355 ;;
  MINGW*" x86_64" | MSYS*" x86_64") archive="blood-$VERSION-windows-x86_64.zip" sum=5db3eb5c56217271f373b0000e5e6f8943a2eb22bf043af9d9da8aa95a2869dc ;;
  *) echo "There is no Blood $VERSION for $(uname -sm)" >&2; exit 1 ;;
esac

mkdir -p "$dir"
curl -fsSL --retry 3 -o "$dir/$archive" "https://github.com/anomalyco/blood/releases/download/v$VERSION/$archive"
if command -v sha256sum >/dev/null; then
  echo "$sum  $dir/$archive" | sha256sum -c - >&2
else
  echo "$sum  $dir/$archive" | shasum -a 256 -c - >&2
fi
case "$archive" in
  # The tar of Windows reads zip files; the one of Git for Windows does not.
  *.zip) "$(cygpath "$SYSTEMROOT")/System32/tar.exe" -xf "$(cygpath -m "$dir/$archive")" -C "$(cygpath -m "$dir")"; bin="$dir/bin" ;;
  *) tar -xzf "$dir/$archive" -C "$dir"; bin="$dir" ;;
esac
rm "$dir/$archive"
echo "$bin"
