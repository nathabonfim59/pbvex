import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pocketBaseMigrationsWarning } from '../src/migrations/pocketbase.js';
import { createSchemaMigrationScaffold, migrationSlug } from '../src/migrations/schemaScaffold.js';

describe('migration scaffolding', () => {
  let rootDir: string | undefined;

  afterEach(async () => {
    if (rootDir) await rm(rootDir, { recursive: true, force: true });
    rootDir = undefined;
  });

  it('normalizes safe migration names', () => {
    expect(migrationSlug('Create Users Auth')).toBe('create_users_auth');
    expect(migrationSlug('addOAuthProvider')).toBe('add_oauth_provider');
    expect(() => migrationSlug('../../')).toThrow(/letter or number/);
  });

  it('warns about PocketBase migrations, which this server never runs', async () => {
    rootDir = await mkdtemp(path.join(tmpdir(), 'pbvex-migration-'));
    expect(pocketBaseMigrationsWarning(rootDir)).toBeUndefined();
    expect(pocketBaseMigrationsWarning(rootDir, 'custom')).toContain('0 migration(s) in custom will not run');

    await mkdir(path.join(rootDir, 'pbvex', 'pocketbaseMigrations'), { recursive: true });
    await writeFile(path.join(rootDir, 'pbvex', 'pocketbaseMigrations', '1_users.js'), 'migrate(() => {});');
    expect(pocketBaseMigrationsWarning(rootDir)).toContain('1 migration(s) in pbvex/pocketbaseMigrations will not run');
  });

  it('writes a typed PBVex migration from table descriptors', async () => {
    rootDir = await mkdtemp(path.join(tmpdir(), 'pbvex-schema-migration-'));
    const result = await createSchemaMigrationScaffold({
      rootDir,
      name: 'Add Active',
      table: 'users',
      now: new Date('2026-07-18T12:00:00Z'),
      sourceTable: { tableName: 'users', fields: { name: { type: 'string' } } },
      targetTable: { tableName: 'users', fields: { name: { type: 'string' }, active: { type: 'boolean' } } },
    });
    expect(path.basename(result.migrationPath)).toBe('1784376000_add_active.ts');
    const source = await readFile(result.migrationPath, 'utf8');
    expect(source).toContain("import { defineMigration } from 'pbvex/server'");
    expect(source).toContain("table: \"users\"");
    expect(source).toContain('active\": v.boolean()');
  });
});
