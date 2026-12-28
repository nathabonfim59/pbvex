// Fails when `blood lint` reports more findings of a kind in a declaration or file than scripts/blood-lint.json
// lists. usage: node scripts/blood-lint.mjs [--update]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const known = fileURLToPath(new URL('./blood-lint.json', import.meta.url));
const run = spawnSync('blood', ['lint'], { cwd: fileURLToPath(new URL('../server', import.meta.url)), encoding: 'utf8', maxBuffer: 1 << 28 });
if (run.error) throw run.error;
const output = `${run.stdout}${run.stderr}`;

// "WHERE: LEVEL lint[RULE] (DECLARATION): ..."; line numbers change too often to compare.
const found = {};
const lines = new Map();
for (const line of output.split(/\r?\n/)) {
  const match = /^(\S.*?): (warning|advice) lint\[(\w+)\] \((.+?)\): /.exec(line);
  if (!match) continue;
  const key = `${match[3]} ${match[4]}`;
  found[key] = (found[key] ?? 0) + 1;
  lines.set(key, [...(lines.get(key) ?? []), line]);
}
// Errors, or output that this script can't read.
if (/^.*: error/m.test(output) || (run.status !== 0 && lines.size === 0)) {
  process.stderr.write(output);
  process.exit(1);
}

if (process.argv.includes('--update')) {
  writeFileSync(known, `${JSON.stringify(Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`);
  console.log(`Listed ${lines.size} kinds of findings.`);
} else {
  const allowed = JSON.parse(readFileSync(known, 'utf8'));
  const fresh = Object.keys(found).filter((key) => found[key] > (allowed[key] ?? 0));
  for (const key of fresh) console.error(lines.get(key).join('\n'));
  if (fresh.length > 0) {
    console.error(`\nNew lint findings. Fix them, or accept them with: node scripts/blood-lint.mjs --update`);
    process.exit(1);
  }
  console.log(`No new lint findings (${Object.values(found).reduce((a, b) => a + b, 0)} known).`);
}
