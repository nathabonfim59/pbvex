// Puts the servers of all platforms into @pbvex/server. usage: node stage-server-binaries.mjs [DIR]
// DIR holds PLATFORM/pbvex for each, by default bin/.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { binaryName, platforms, repoRoot, stageBinaries } from './server-platforms.mjs';

const dir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'bin'));
const sources = Object.fromEntries(Object.keys(platforms).map((key) => [key, path.join(dir, key, binaryName(key))]));
const missing = Object.keys(sources).filter((key) => !existsSync(sources[key]));
if (missing.length > 0) throw new Error(`${dir} has no server for: ${missing.join(', ')}`);
await stageBinaries(sources);
