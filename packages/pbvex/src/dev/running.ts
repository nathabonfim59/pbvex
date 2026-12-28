import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * What `pbvex dev` leaves for the other commands while it runs, so that they can use its server too. The token only
 * works for that server, and only as long as it runs.
 */
interface Running {
  url: string;
  token: string;
  pid: number;
}

const fileOf = (rootDir: string) => path.join(rootDir, '.pbvex', 'dev', 'local', 'server.json');

function read(rootDir: string): Running | undefined {
  try {
    const { url, token, pid } = JSON.parse(readFileSync(fileOf(rootDir), 'utf8')) as Partial<Running>;
    return typeof url === 'string' && typeof token === 'string' && Number.isSafeInteger(pid) && pid! > 0 ? { url, token, pid: pid! } : undefined;
  } catch {
    return undefined;
  }
}

function runs(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function sameServer(left: string, right: string): boolean {
  try {
    return new URL(left).origin === new URL(right).origin;
  } catch {
    return false;
  }
}

/** Keeps the data and the token of `pbvex dev` out of Git, also in a project whose own .gitignore doesn't name them. */
export function ignoreDevFiles(rootDir: string): void {
  const dir = path.join(rootDir, '.pbvex', 'dev');
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(path.join(dir, '.gitignore'), '*\n', { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

/** Writes the token where only this user can read it. The result removes it again. */
export function announceDevServer(rootDir: string, url: string, token: string): () => void {
  const file = fileOf(rootDir);
  mkdirSync(path.dirname(file), { recursive: true });
  // The mode counts only for a new file, and one can be left from a process that was killed.
  rmSync(file, { force: true });
  writeFileSync(file, JSON.stringify({ url, token, pid: process.pid } satisfies Running) + '\n', { mode: 0o600, flag: 'wx' });
  return () => {
    if (read(rootDir)?.token === token) rmSync(file, { force: true });
  };
}

/** The token of the `pbvex dev` that runs in this project, if its server is the one at `url`. */
export function devServerToken(rootDir: string, url: string): string | undefined {
  const running = read(rootDir);
  return running && sameServer(running.url, url) && runs(running.pid) ? running.token : undefined;
}
