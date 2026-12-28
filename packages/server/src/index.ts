import { accessSync, chmodSync, constants, existsSync, readFileSync } from 'node:fs';
import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ServerBinaryManifestEntry {
  file: string;
  os: string;
  arch: string;
  sha256: string;
  size: number;
}

export interface ServerBinaryManifest {
  version: 1;
  binaries: Record<string, ServerBinaryManifestEntry>;
}

export interface ResolveServerBinaryOptions {
  platform?: NodeJS.Platform;
  arch?: string;
  env?: NodeJS.ProcessEnv;
}

/** Platforms that the server had while it was written in Go. */
const LAST_GO_PLATFORMS = new Set(['linux-arm', 'linux-s390x', 'linux-ppc64', 'win32-arm64']);

const packageRoot = fileURLToPath(new URL('..', import.meta.url));

function executableAccessMode(platform: NodeJS.Platform): number {
  return platform === 'win32' ? constants.F_OK : constants.X_OK;
}

export function readServerBinaryManifest(): ServerBinaryManifest {
  const manifestPath = path.join(packageRoot, 'bin', 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error(
      `@pbvex/server is installed without bundled server binaries. Reinstall PBVex or install @pbvex/server explicitly. Missing: ${manifestPath}`,
    );
  }
  const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as ServerBinaryManifest;
  if (parsed.version !== 1 || !parsed.binaries || typeof parsed.binaries !== 'object') {
    throw new Error(`@pbvex/server contains an invalid binary manifest at ${manifestPath}`);
  }
  return parsed;
}

export function resolveServerBinary(options: ResolveServerBinaryOptions = {}): string {
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const env = options.env ?? process.env;
  const override = env.PBVEX_SERVER_BINARY;
  if (override) {
    const resolved = path.resolve(override);
    try {
      accessSync(resolved, executableAccessMode(platform));
    } catch {
      throw new Error(`PBVEX_SERVER_BINARY is not an executable file: ${resolved}`);
    }
    return resolved;
  }

  const manifest = readServerBinaryManifest();
  const key = `${platform}-${arch}`;
  const entry = manifest.binaries[key];
  if (!entry) {
    const supported = Object.keys(manifest.binaries).sort().join(', ');
    throw new Error(
      `The PBVex server does not run on ${key}. It is available for: ${supported || 'none'}. ` +
        `${LAST_GO_PLATFORMS.has(key) ? 'The last version for this platform is 0.7.1: npm install pbvex@0.7.1. ' : ''}` +
        `You can still develop here against a server on another computer: use 'pbvex dev --no-backend' or ` +
        `'pbvex deploy' with --url. If you have built the server yourself, set PBVEX_SERVER_BINARY to its path.`,
    );
  }

  const binary = path.join(packageRoot, 'bin', entry.file);
  if (platform !== 'win32' && existsSync(binary)) {
    // npm only preserves executable modes for package `bin` entries. The
    // platform binaries are package data, so restore their mode after unpack.
    try {
      chmodSync(binary, 0o755);
    } catch {
      // The access check below reports a useful error for read-only installs.
    }
  }
  try {
    accessSync(binary, executableAccessMode(platform));
  } catch {
    throw new Error(
      `The bundled PBVex backend for ${key} is missing or not executable: ${binary}. ` +
        `Reinstall PBVex or install @pbvex/server explicitly.`,
    );
  }
  return binary;
}

export function spawnServer(
  args: readonly string[],
  options: SpawnOptions & ResolveServerBinaryOptions = {},
): ChildProcess {
  const { platform, arch, env, ...spawnOptions } = options;
  const binary = resolveServerBinary({ platform, arch, env });
  return spawn(binary, [...args], { ...spawnOptions, env: env ?? process.env });
}

/**
 * Runs the server in the foreground until it ends, and returns its exit code. Asking this process to stop
 * stops the server too, so a process manager never leaves it running alone.
 */
export async function runServer(args: readonly string[]): Promise<number> {
  const child = spawnServer(args, { stdio: 'inherit' });
  const forward = (signal: NodeJS.Signals) => child.kill(signal);
  process.on('SIGINT', forward);
  process.on('SIGTERM', forward);
  try {
    return await new Promise((resolve, reject) => {
      child.once('error', (error) => reject(new Error(`Failed to start the PBVex server: ${error.message}`)));
      child.once('exit', (code) => resolve(code ?? 1));
    });
  } finally {
    process.off('SIGINT', forward);
    process.off('SIGTERM', forward);
  }
}
