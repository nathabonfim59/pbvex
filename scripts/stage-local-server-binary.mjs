// Builds the server for this computer and puts it into @pbvex/server. PBVEX_SERVER_BINARY skips the build.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { binaryName, platforms, repoRoot, stageBinaries } from './server-platforms.mjs';

const key = `${process.platform}-${process.arch}`;
if (!platforms[key]) throw new Error(`There is no PBVex server for ${key}`);
let binary = process.env.PBVEX_SERVER_BINARY;
if (!binary) {
  binary = path.join(repoRoot, 'bin', key, binaryName(key));
  execFileSync('bash', [path.join(repoRoot, 'scripts', 'build-server.sh'), key, binary], { stdio: 'inherit' });
}
await stageBinaries({ [key]: path.resolve(binary) });
