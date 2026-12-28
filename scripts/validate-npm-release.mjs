import { readFile } from 'node:fs/promises';

const expected = process.argv[2];
if (!expected || expected.startsWith('v')) {
  throw new Error(`Expected a version normalized by validate-tag.sh, got ${JSON.stringify(expected)}`);
}

// Versions before 2.0.0 are another program.
if (Number(expected.split('.')[0]) < 2) throw new Error(`${expected} must not be released from here: this server begins with 2.0.0`);

const main = await readFile(new URL('../server/main.blood', import.meta.url), 'utf8');
const serverVersion = /const VERSION: str = "([^"]+)"/.exec(main)?.[1];
if (serverVersion !== expected) throw new Error(`server/main.blood version ${serverVersion} does not match release ${expected}`);

// npm refuses provenance for a package that names another repository than the one that publishes it.
const repository = process.env.GITHUB_REPOSITORY ?? 'nathabonfim59/pbvex';

const manifests = new Map([
  ['packages/protocol/package.json', '@pbvex/protocol'],
  ['packages/server/package.json', '@pbvex/server'],
  ['packages/pbvex/package.json', 'pbvex'],
  ['packages/client/package.json', '@pbvex/client'],
  ['packages/react/package.json', '@pbvex/react'],
  ['packages/svelte/package.json', '@pbvex/svelte'],
]);

for (const [file, name] of manifests) {
  const manifest = JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
  if (manifest.name !== name) {
    throw new Error(`${file} must publish as ${name}, got ${manifest.name}`);
  }
  if (manifest.private === true) throw new Error(`${file} is private and cannot be published`);
  if (manifest.version !== expected) {
    throw new Error(`${file} version ${manifest.version} does not match release ${expected}`);
  }
  if (manifest.repository?.url !== `git+https://github.com/${repository}.git`) {
    throw new Error(`${file} names the repository ${manifest.repository?.url}, but ${repository} publishes it`);
  }
  if (manifest.publishConfig?.provenance !== true) {
    throw new Error(`${file} must enable publishConfig.provenance`);
  }
}

console.log(`All publishable package versions match ${expected}.`);
