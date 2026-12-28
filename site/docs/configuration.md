# Configuration

All options of the server.

Options are given to `pbvex serve`, or as variables in its environment. An option on the command line wins. Changes need a restart.

```sh
pbvex --help
```

Options that are on or off take `true` or `false`, as in `--admin-ui true` or `--admin-ui=true`. The option alone means `true`.

| Option | Default | Meaning |
| --- | --- | --- |
| `--http` | `127.0.0.1:8090` | Address and port to listen on, IPv4 only. `:8090` means all addresses of the machine |
| `--dir` | `./pb_data` | Where data is kept |
| `--publicDir` | `./pb_public` | Pages to serve at `/`, such as the build of your app. Files and directories whose name starts with a dot are not served, except `/.well-known/` |
| `--indexFallback` | `true` | Answer unknown pages with `index.html` |
| `--appUrl`, `PBVEX_APP_URL` | `http://localhost:PORT` | The public address. Links in emails and links to files start with it |
| `--trustedProxies`, `PBVEX_TRUSTED_PROXIES` | none | Addresses of your proxies, such as `127.0.0.1,10.0.0.0/8` |
| `--queryTimeout` | `30` | How many seconds a function may run, from 1 to 100 |
| `--admin-ui` | `false` | Serve the [dashboard](dashboard.md) |
| `--databaseUrl`, `PBVEX_DATABASE_URL` | none | The address of [another database](databases.md) |
| `PBVEX_DATABASE_TOKEN` | none | The token for Turso |
| `--databaseConnections`, `PBVEX_DATABASE_CONNECTIONS` | `24` | The most connections to Postgres |
| `--dev` | `false` | Log more |
| `PBVEX_DEV_DEPLOY_TOKEN` | none | A password for uploading apps without an administrator. Only for a server that listens on `127.0.0.1` |

## Files

Times are written like `15m`, `1h` or `24h`, and sizes in bytes.

| Option | Default | Meaning |
| --- | --- | --- |
| `--storageMaxFileSize`, `PBVEX_STORAGE_MAX_FILE_SIZE` | `67108864` | The largest file, 64 MiB. At most 1 GiB |
| `--storageMaxFiles`, `PBVEX_STORAGE_MAX_FILES` | `0` | The most files, or 0 for no limit |
| `--storageAllowedTypes`, `PBVEX_STORAGE_ALLOWED_TYPES` | all | Such as `image/*,application/pdf` |
| `--storageTokenMaxSize`, `PBVEX_STORAGE_TOKEN_MAX_SIZE` | `0` | The largest file for one upload link, if it is less than the largest file |
| `--storageUploadTtl`, `PBVEX_STORAGE_UPLOAD_TTL` | `1h` | How long an upload link works |
| `--storageUrlSignTtl`, `PBVEX_STORAGE_URL_SIGN_TTL` | `15m` | How long a link to a file works |
| `--storagePublicCacheTtl`, `PBVEX_STORAGE_PUBLIC_CACHE_TTL` | `5m` | How long browsers and caches may keep public files |
| `--storageCleanupInterval`, `PBVEX_STORAGE_CLEANUP_INTERVAL` | `1h` | How often the server looks for leftovers of files, such as those of broken uploads |
| `--storageBaseUrl`, `PBVEX_STORAGE_BASE_URL` | `--appUrl` | What links to files start with |
| `--storageBasePath`, `PBVEX_STORAGE_BASE_PATH` | `/api/pbvex/storage` | Where files are, under `/api/pbvex/` |

For a bucket, see [Files](files.md#in-a-bucket).

## Emails

These are only variables, not options.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PBVEX_APP_NAME` | the sender's name, or `Acme` | The name of your app in emails |
| `PBVEX_SMTP_HOST` | none | The mail server. Without it, no email is sent |
| `PBVEX_SMTP_PORT` | `587` | |
| `PBVEX_SMTP_TLS` | `true` for port 465 | TLS from the start |
| `PBVEX_SMTP_USERNAME`, `PBVEX_SMTP_PASSWORD` | none | |
| `PBVEX_SMTP_SENDER_NAME` | `Support` | |
| `PBVEX_SMTP_SENDER_ADDRESS` | `support@example.com` | |
| `PBVEX_SMTP_ENABLED` | `true` with a host | `false` turns email off |
