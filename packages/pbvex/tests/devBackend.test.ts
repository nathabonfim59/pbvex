import { describe, expect, it } from 'vitest';
import { managedBackendArgs, managedBackendEnv } from '../src/dev/backend.js';

describe('managed development backend arguments', () => {
  it('enables concise PBVex handler logs without enabling debug mode', () => {
    expect(managedBackendEnv('token', { PATH: '/bin' })).toEqual({
      PATH: '/bin',
      PBVEX_DEV_DEPLOY_TOKEN: 'token',
      PBVEX_HANDLER_LOG_STDERR: '1',
    });
    expect(managedBackendArgs('/tmp/data', '127.0.0.1:8090')).not.toContain('--dev=true');
  });

  it('enables the admin UI by default after the serve subcommand', () => {
    expect(managedBackendArgs('/tmp/data', '127.0.0.1:8090')).toEqual([
      '--dir',
      '/tmp/data',
      'serve',
      '--admin-ui',
      '--http',
      '127.0.0.1:8090',
    ]);
  });

  it('can disable the admin UI while retaining debug logging', () => {
    expect(managedBackendArgs('/tmp/data', '127.0.0.1:8090', { adminUI: false, debug: true })).toEqual([
      '--dir',
      '/tmp/data',
      '--dev=true',
      'serve',
      '--http',
      '127.0.0.1:8090',
    ]);
  });

  it('sets the configured origin for generated storage URLs', () => {
    expect(managedBackendArgs('/tmp/data', '127.0.0.1:8084', {
      storageBaseUrl: 'http://127.0.0.1:8084',
    })).toContain('http://127.0.0.1:8084');
  });
});
