import { createHash } from 'node:crypto';
import { chmod, copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The platforms that have a server, as Node.js names them, with their names in release archives. */
export const platforms = {
  'linux-x64': { os: 'linux', arch: 'amd64' },
  'linux-arm64': { os: 'linux', arch: 'arm64' },
  'darwin-arm64': { os: 'darwin', arch: 'arm64' },
  'darwin-x64': { os: 'darwin', arch: 'amd64' },
  'win32-x64': { os: 'windows', arch: 'amd64' },
};

export const binaryName = (key) => (key.startsWith('win32-') ? 'pbvex.exe' : 'pbvex');

/** Puts binaries, given by platform, into @pbvex/server in place of the ones that are there. */
export async function stageBinaries(sources) {
  const outputDir = path.join(repoRoot, 'packages', 'server', 'bin');
  for (const entry of await readdir(outputDir, { withFileTypes: true })) {
    if (entry.isDirectory()) await rm(path.join(outputDir, entry.name), { recursive: true });
  }
  await rm(path.join(outputDir, 'manifest.json'), { force: true });

  const binaries = {};
  for (const [key, source] of Object.entries(sources)) {
    const file = `${key}/${binaryName(key)}`;
    const destination = path.join(outputDir, file);
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(source, destination);
    await chmod(destination, 0o755);
    binaries[key] = {
      file,
      ...platforms[key],
      sha256: createHash('sha256').update(await readFile(destination)).digest('hex'),
      size: (await stat(destination)).size,
    };
  }
  await writeFile(path.join(outputDir, 'manifest.json'), `${JSON.stringify({ version: 1, binaries }, null, 2)}\n`);
  console.log(`Staged the PBVex server for ${Object.keys(binaries).join(', ')}`);
}
