#!/bin/sh
# Writes COUNT mutated manifests with the Go server's verdicts: manifests.sh GO_BACKEND COUNT SEED MANIFEST...
set -eu
here=$(cd "$(dirname "$0")" && pwd)
backend=$(cd "$1" && pwd)
shift
overlay=$(mktemp)
trap 'rm -f "$overlay"' EXIT
# The overlay places the generator inside the Go module for this build only; nothing is written there.
printf '{"Replace":{"%s/cmd/zz_manifests/main.go":"%s/manifests/main.go"}}' "$backend" "$here" > "$overlay"
cd "$backend"
go run -overlay "$overlay" ./cmd/zz_manifests "$@"
