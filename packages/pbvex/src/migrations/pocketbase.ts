import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** What someone needs to know who still uses the migrations of the PocketBase based server. */
export const POCKETBASE_MIGRATIONS_REMOVED =
  'PocketBase migrations are not available: this version of the PBVex server does not contain PocketBase. ' +
  "Change tables in pbvex/schema.ts and transform documents with 'pbvex migrations create'. " +
  "To move the accounts, data and files of an older server, use 'pbvex-server import OLD_DIR --dir NEW_DIR'.";

/** Returns a warning when a project has PocketBase migrations, or passes a directory of them. */
export function pocketBaseMigrationsWarning(rootDir: string, override?: string): string | undefined {
  const dir = override ? path.resolve(rootDir, override) : path.join(rootDir, 'pbvex', 'pocketbaseMigrations');
  const files = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.js')) : [];
  if (override === undefined && files.length === 0) return undefined;
  return `Warning: the ${files.length} migration(s) in ${path.relative(rootDir, dir) || '.'} will not run. ${POCKETBASE_MIGRATIONS_REMOVED}`;
}
