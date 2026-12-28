# Changes to PsychoScript for PBVex

Vendored from https://github.com/anomalyco/psychoscript (`blood/`, MIT) at the commit in `UPSTREAM_COMMIT`.
Tests for every change are in `src/pbvex_additions_tests.blood`.

- `Symbol()`, `Symbol.for()` and `Symbol.keyFor()` work. A run may make 65,536 symbols.
- `new` works on plain functions, and their `prototype` exists when read.
- `Array.prototype` readers (`slice`, `map`, `join`, ...) accept array-likes such as `arguments`.
- `Object.setPrototypeOf` is registered (upstream implements it but doesn't expose it).
- `new.target` works in functions and constructors, though not inside arrow functions.
- `sort()` without a comparator compares text, as in JavaScript. Upstream compares numbers as numbers and refuses objects.
- `toFixed` rounds by the exact value.
- `String.prototype.normalize` works (`src/builtin/norm.blood`; its tables come from `scripts/unicode.py`).
- `TextEncoder.encode(undefined)` gives no bytes, as the standard says. Upstream encodes the word.
- `ps.number_text` writes a number as JavaScript does.
- `prepared.blood` keeps a run's starting state, so that each call doesn't start the bundle from nothing.
- `ffi/` is left out, and `regex` comes from Blood's own packages.

Known differences from JavaScript that remain: `new obj.method()` doesn't throw, private `#fields` and static
blocks don't parse (the bundler lowers them), and there is no `Proxy` or `Intl`.
