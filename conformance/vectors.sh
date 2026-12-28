#!/bin/sh
# Writes COUNT random vectors for SEED using the Go server's own code: vectors.sh GO_BACKEND COUNT SEED
set -eu
here=$(cd "$(dirname "$0")" && pwd)
backend=$(cd "$1" && pwd)
overlay=$(mktemp)
trap 'rm -f "$overlay"' EXIT
# The overlay places the generator inside the Go module for this build only; nothing is written there.
printf '{"Replace":{"%s/cmd/zz_vectors/main.go":"%s/vectors/main.go"}}' "$backend" "$here" > "$overlay"
cd "$backend"
go run -overlay "$overlay" ./cmd/zz_vectors "$2" "$3"
