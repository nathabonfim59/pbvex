# PBVex

A server for PBVex apps in one program, written in [Blood](https://github.com/anomalyco/blood), with the packages to
write and use the apps. Apps are written in TypeScript as before, with the same command line, generated types and
client packages. Functions run on [PsychoScript](https://github.com/anomalyco/psychoscript), a JavaScript engine in
Blood, whose copy in `vendor/` has the changes listed in `vendor/psychoscript/PBVEX.md`.

```sh
npm install --save-dev pbvex
npx pbvex init
npx pbvex dev
```

To run the server alone, install `@pbvex/server` or take a program from the releases:

```sh
pbvex-server superuser create you@example.com -     # reads the password from the input
pbvex-server serve --http 127.0.0.1:8090 --dir ./pb_data
```

It runs on Linux (x64 and arm64, any distribution), macOS 15 (arm64 and x64) and, as an experiment, Windows (x64).
The [documentation](site/docs) begins with [Getting started](site/docs/getting-started.md), and [CONTRIBUTING.md](CONTRIBUTING.md) says how to build it.
`npx skills add nathabonfim59/pbvex` teaches coding assistants to use it.

`serve --admin-ui` turns on the administrators' dashboard at `/_/`. The links in the server's own account emails lead to
`/_/` too. Without the dashboard there is only a small page for them, or your app's own `_/index.html`.

## Databases

Without further options, everything is in one SQLite file in the data directory. For another database, give its
address:

```sh
PBVEX_DATABASE_URL=postgres://user:password@host/database bin/pbvex serve
PBVEX_DATABASE_URL=libsql://name.turso.io PBVEX_DATABASE_TOKEN=… bin/pbvex serve
```

`--databaseUrl` does the same, but other users of the machine can see arguments, so it isn't for passwords. The
address is never logged with its password, and functions can't read these variables. The tables are made at the
first start.

| | SQLite | Postgres 13 or later | PGlite | Turso, libSQL |
|---|---|---|---|---|
| For | one server | many writes, several servers | development, tests, small apps | a small database elsewhere |
| Mutations | one at a time | in parallel | one at a time | one at a time |
| Queries during a mutation | go on | go on | wait | go on |
| Several PBVex servers | no | yes | no | yes, see below |

**SQLite on Windows** can have only one connection to its file, because the driver locks all of it. Queries that run at
the same time share it and go on beside each other, but mutations, sign-ins and later queries wait for them. A query that
waits for something holds up the others, and `pbvex superuser` and `pbvex export` only work while the server is stopped.

On all of them a mutation is one serializable transaction, and a query sees one moment of the database however
often it reads. Actions have no transaction.

**Postgres.** When two mutations get in each other's way, one of them runs again, so a mutation can run more than
once before its changes are kept. Many that change the same document are not faster than in SQLite. The server
uses up to 24 connections (`--databaseConnections`), and a query or mutation holds one from its first read to its
end. Addresses take `sslmode`; TLS is version 1.3 only, and connections are IPv4 only.

Several servers can use one database. They tell each other about changes with `LISTEN` and `NOTIFY`, so live queries
follow within milliseconds, and look for themselves every five seconds in case a message was lost. Such servers need
the same `--dir` on a shared disk, or S3, for stored files. They count as one owner of the bucket. A proxy has to send a client to the same server each
time, because live queries and OAuth sign-ins are in the memory of one. So are the logs in the dashboard. Wrong
passwords are counted in the database, by all servers together.

**PGlite** has a single session for everybody. Run its socket server (`@electric-sql/pglite-socket`) with its default
of one connection, and pass `?sslmode=disable`. A query that waits for something holds up all others, and commands
such as `pbvex superuser` or `pbvex export` only work while the server is stopped.

**Turso** is reached over HTTP, and every statement is a round trip. It ends a transaction after a few seconds, so
mutations and queries that read have to be short. One transaction writes at a time, on Turso's new engine too: its
`BEGIN CONCURRENT` doesn't notice when a mutation has read what another one changes. Several servers notice each
other's changes within about a second. This was tested with a libSQL server, not with Turso's service. A token is only
sent over TLS, or to this machine. Several servers count wrong passwords and emails each for itself.

What differs from SQLite:

- On Postgres and PGlite the values of an indexed field, with all fields of the index together, can have about 2,600
  bytes. Longer ones are refused, and the log says which index it was.
- Calculations in filters that get too large for a number fail on Postgres, where SQLite gives infinity. The remainder of
  a division by a fraction such as `0.1` can differ in the last digits.
- Postgres can't keep NUL characters in names and messages of the server itself. In documents they are kept.

With a database outside the data directory, stored files that the database doesn't know are never deleted, since they can
belong to a SQLite database that was used before. The server logs how many there are.

### Moving to another database

```sh
bin/pbvex export FILE
PBVEX_DATABASE_URL=… bin/pbvex restore FILE --dir NEW_DIR
```

The file has everything: documents, accounts, sessions, jobs, deployments, keys and stored files. It is a secret, and
only its owner can read it. `restore` needs an empty database and no stored files. If it is interrupted, no server
starts with that database until it is emptied. `export` can run beside the server and has one moment of the
database; stored files that are deleted meanwhile make it fail. On Turso, stop the server first. To come from the
PocketBase version, use `import` first and then move from SQLite.

## Behind a proxy

Set `--appUrl` to the public address, and `--trustedProxies` to the addresses of the proxies, such as
`--trustedProxies 127.0.0.1,10.0.0.0/8` (or `PBVEX_TRUSTED_PROXIES`). Only those are believed when they say in
`X-Forwarded-For` who their client is. Without it, all clients of a proxy count as one address, and one of them who
guesses passwords uses up the tries of the others.

## Wrong passwords

Wrong passwords and one-time codes are counted in memory, or in the database when it is Postgres. Too many are
answered with `429` and `Retry-After`:

- 10 passwords in 5 minutes for one account from one address,
- 100 in 5 minutes from one address for any accounts,
- 50 in 10 minutes for one account from any addresses. After that, each address has one try, so that nobody can keep
  the owner out.

An address from which an account has signed in before is only held to the first. For codes these are 5, 50 and 20. A
restart forgets the counts, except on Postgres, where several servers count together.

## Moving from the PocketBase version

```sh
pbvex-server import OLD_DIR --dir NEW_DIR
```

This copies accounts, app data and files, and only reads the old directory. Stop the old server first.

What is different:

- There are no JavaScript hooks or PocketBase migrations. The options for them are accepted and ignored, with a notice.
- The dashboard is another one, with an API of its own under `/api/pbvex/admin`. `--admin-ui` turns it on.
- It gets no TLS certificates by itself. Run it behind a proxy and set `--appUrl`.
- It listens on IPv4 only. It reaches other servers over IPv4 and IPv6, and tries IPv4 first.
- `PBVEX_DEV_DEPLOY_TOKEN` only works for a server on a loopback address.
- Rules for reading and changing accounts can only be empty, `verified = true`, or administrators only.
- One address can have 100 live connections without signing in.
- Stored files are sent with a content security policy, and their type is found from what is in them.
- Open subscriptions move to a new deployment without connecting again.

## Good to know

- Outgoing TLS is version 1.3 only.
- Blood ends a whole process at a fault such as an index out of range. That is why apps' functions and image
  decoding run in processes of their own, called engines: a fault there fails one call and is logged. `pbvex
  serve` also watches over the server itself and starts it again within a fraction of a second, but requests
  that were running are then lost. After eight faults in a row soon after starting it gives up with status 101.
- Signing in through OAuth, and mail over TLS, haven't been tried against real services.

## Backups

`pbvex export FILE` writes a complete copy, also while the server runs. With SQLite you can also stop the server and copy the
data directory. While it runs, `pbvex.db` alone isn't complete.

## Tests

```sh
blood test server/src
python3 conformance/live/services.py SERVER conformance/app/artifact.json   # mail and S3 stand-ins
node conformance/live/admin.mjs SERVER                                   # admin API, limits, deployment errors
node conformance/live/access.mjs SERVER conformance/app/artifact.json       # who may use each route
node conformance/live/engines.mjs SERVER conformance/app/artifact.json   # faults in functions
node conformance/live/fuzz.mjs SERVER conformance/app/artifact.json 30   # damaged requests
PBVEX_REPO=$PWD conformance/live/smoke.sh --binary SERVER                   # with the real command line tools
PBVEX_REPO=$PWD node conformance/live/compare.mjs URL_A URL_B conformance/app/artifact.json   # against the Go server
PBVEX_REPO=$PWD node conformance/live/databases.mjs SERVER                  # snapshots, conflicts, arithmetic, speed
PBVEX_REPO=$PWD node conformance/live/schema.mjs SERVER                     # schema changes and migrations
conformance/live/move.sh SERVER DATA_DIR EMPTY_DATABASE_URL...           # export and restore, through each database
node conformance/live/detach.mjs SERVER [EMPTY_DATABASE_URL]              # a copy that has nothing to do with the original
```

With `PBVEX_DATABASE_URL` set to an empty database, `databases.mjs`, `schema.mjs`, `services.py` and `smoke.sh` test
that one. `ONE_SERVER=1` tells `databases.mjs` that it is PGlite. `admin.mjs` starts several servers and takes their
databases from `PBVEX_TEST_DATABASES`; its first lines say what else it takes.

## License

[MIT](LICENSE). The server also contains the works listed in
[THIRD-PARTY-NOTICES.md](packages/server/THIRD-PARTY-NOTICES.md).
