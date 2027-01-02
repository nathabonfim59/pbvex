---
name: pbvex-operations
description: Run a PBVex server that is already there. Covers deploying from CI, going back, backups, new versions of the server, moving from 0.7, choosing or changing the database, several servers, limits, logs, jobs and finding the cause of trouble.
---

# Running PBVex

The app and the server are two things. `npx pbvex deploy` changes the app. A new version of the server is a new program and a restart. Ask before you do either on a real server.

## Deploying

```sh
npx pbvex typecheck
npx pbvex build --check
npx pbvex migrations plan --target production
npx pbvex deploy --target production
```

The last two need the token of an administrator, in `PBVEX_PRODUCTION_TOKEN` or `PBVEX_TOKEN`. Don't use `--token`: other users of the machine can see it. The token is valid for a day, so a CI job [gets a new one](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md#upload-your-app) with a password from its secret store. `PBVEX_DEV_DEPLOY_TOKEN` is only for servers that listen on the same machine, such as in [tests](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/testing.md).

A deployment goes live completely or not at all. If it is refused, the one before stays active, and the answer names the field or function. `migrations plan` compares only schemas. It doesn't look at documents, so it can't promise that they fit.

`npx pbvex rollback --target production` goes back to the deployment before and runs the `down` functions. The server keeps the last ten. It doesn't change the version of the server.

## Backups and versions

- `pbvex export FILE` writes everything into one file while the server runs, and `pbvex restore` fills an empty place from it: [Backups](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/backups.md). Never copy `pbvex.db` alone from a running server. The file has everybody's data and the signing keys.
- Before a new version of the server: make a backup, read `CHANGELOG.md`, then [replace the program](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md#a-new-version-of-the-server).
- From 0.7 and before, the data has to be [imported](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/upgrading.md#the-data) into a new directory. The new server doesn't open the old one.

## Running an internal function

To fill in first data or to repair something, an administrator can call any function, also an internal one:

```sh
curl https://app.example.com/api/pbvex/admin/functions/run \
  -H "Authorization: Bearer $PBVEX_TOKEN" -H 'content-type: application/json' \
  -d '{"name":"…","args":{}}'
```

The name is `internal.rooms.seed._path` from `pbvex/_generated/api`, so do it in a small script that imports it. The answer can be `200` with `"ok": false`. Write such a function so that a second time does no harm.

## Which database

SQLite needs nothing and is right for most apps. Postgres is for many writes or several servers, PGlite for development and tests, and Turso is an experiment. [Databases](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/databases.md) compares them and shows how to move. Give an address with a password in `PBVEX_DATABASE_URL`, not as an option.

One data directory belongs to one server. Several servers need Postgres or, as an experiment, Turso, the same files, and a proxy that keeps each client on one server.

## When something is wrong

1. `curl https://app.example.com/api/health`, and `systemctl status pbvex`.
2. The log, `journalctl -u pbvex`. An error in the client has a `requestId`, which is in the log too.
3. The [dashboard](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/dashboard.md), if it runs with `--admin-ui`: warnings, runs of functions, failed jobs, deployments. What somebody changes there is changed for real.

| What people see | Look at |
| --- | --- |
| Calls work, but nothing updates by itself | the proxy holds back the stream |
| `429` for everybody when signing in | `--trustedProxies` is missing |
| Links in emails or to files lead to `localhost`, or uploads fail in the browser | `--appUrl` |
| Scheduled functions run late | 5 run at a time. Look for one that schedules many at once |
| Emails don't arrive | the `PBVEX_SMTP_…` variables, and the log |
| A function of a component fails after a restart | a variable for its secret isn't set |
| `deploy` is refused because of a field | a [migration](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/schema.md#changes-that-dont) is missing |
| A function takes too long | an index is missing, or it reads too much: [Limits](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/limits.md) |
| Several processes in `ps` | that is [how it works](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md#the-processes) |

Going back to a deployment helps against a bad app. Against a bad server or damaged data, use a backup and the program that fits it.

## Safety

- Keep `/etc/pbvex.env`, backups and the data directory readable only for those who need them.
- Leave the dashboard off, or limit who reaches `/_/`.
- Close [sign-up](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/sign-in.md#who-can-sign-in-and-how) if not everybody should have an account.
- The server gets no certificates and listens on IPv4 only. Keep it on `127.0.0.1` behind a proxy.

Releasing PBVex itself is in the [release guide](https://github.com/nathabonfim59/pbvex/blob/master/docs/releasing.md).
