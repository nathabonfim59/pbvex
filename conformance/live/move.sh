#!/usr/bin/env bash
# Moves the data of a server through other databases and back, and checks that nothing changed.
# usage: move.sh SERVER DATA_DIR [EMPTY_DATABASE_URL...]
# DATA_DIR holds a server's data in SQLite. It is only read, and may be in use.
set -euo pipefail
server="$(realpath "$1")"; from="$2"; shift 2
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
unset PBVEX_DATABASE_URL

"$server" export "$work/0" --dir "$from"
[[ "$(stat -c %a "$work/0")" == 600 ]] || { echo "FAIL others can read the export" >&2; exit 1; }
if "$server" export "$work/0" --dir "$from" 2>/dev/null; then echo "FAIL an export was overwritten" >&2; exit 1; fi
n=0
move() { # NAME DIR [URL]
  PBVEX_DATABASE_URL="${3:-}" "$server" restore "$work/$n" --dir "$2" >/dev/null
  if PBVEX_DATABASE_URL="${3:-}" "$server" restore "$work/$n" --dir "$2" 2>/dev/null; then echo "FAIL $1: restored over data" >&2; exit 1; fi
  PBVEX_DATABASE_URL="${3:-}" "$server" export "$work/$((n + 1))" --dir "$2" >/dev/null
  # The first line has the time of the export.
  cmp <(tail -n +2 "$work/$n") <(tail -n +2 "$work/$((n + 1))") || { echo "FAIL $1 changed the data" >&2; exit 1; }
  n=$((n + 1)); echo "ok   $1"
}
move "SQLite" "$work/dir0"
for url in "$@"; do move "${url%%:*}" "$work/dir$((n + 1))" "$url"; done
move "back to SQLite" "$work/dir$((n + 1))"

head -c "$(($(stat -c %s "$work/0") / 2))" "$work/0" > "$work/half"
if "$server" restore "$work/half" --dir "$work/half-dir" 2>/dev/null; then echo "FAIL half an export was restored" >&2; exit 1; fi
if "$server" migrate --dir "$work/half-dir" 2>/dev/null; then echo "FAIL a half restored database was used" >&2; exit 1; fi
echo "ok   half an export is refused, and so is what it left"
