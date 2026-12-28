# Databases

SQLite is built in. Postgres, PGlite and Turso work too.

Your app is the same on all of them. A mutation is always one transaction that no other can disturb, and a query always sees one moment of the data.

| Database | SQLite | Postgres | PGlite | Turso, libSQL |
| --- | --- | --- | --- | --- |
| Good for | most apps | many writes, several servers | development and tests | a small database elsewhere, as an experiment |
| Mutations | one at a time | side by side | one at a time | one at a time |
| Queries during a mutation | go on | go on | wait | go on |
| Several PBVex servers | no | yes | no | yes |

## SQLite

Without any option, the server keeps its data in `pbvex.db` in the data directory. There is nothing to install and nothing to set up. Start with it.

On Windows, SQLite has only one connection. Queries run side by side, but mutations and sign-ins wait until the running queries end, so keep queries short. Stop the server before you use `pbvex superuser` or `pbvex export`.

## Postgres

It has to be version 13 or later. We test with 16. Make an empty database, and give its address in the environment of the server:

```sh postgres
PBVEX_DATABASE_URL=postgres://chat:PASSWORD@127.0.0.1/chat pbvex serve
```

The server makes its tables when it starts. There is also `--databaseUrl`, but other users of the machine can see options, so don't use it for an address with a password.

In our measurements Postgres took two to four times as many inserts per second as SQLite. It isn't faster if many mutations change the same document. When two get in each other's way, the server runs one of them again.

- The address takes `sslmode`, for example `?sslmode=require`. TLS has to be version 1.3, and connections use IPv4.
- The server uses up to 24 connections. `--databaseConnections` changes that.
- The indexed fields of a document can have about 2,600 bytes together. A longer value is refused, and the log names the index.

### Several servers

Servers with the same database are one app. Live queries on each of them follow the changes of all.

- They need the same files: a [bucket](files.md#in-a-bucket), or the same `--dir` on a shared disk.
- The proxy before them has to keep each client on one server, because its live queries are there.
- Each server shows only its own log in the dashboard. On Postgres they count wrong passwords together, on Turso each by itself.

## PGlite

[PGlite](https://pglite.dev) is Postgres inside Node.js, so a test needs no installation. This starts one that forgets everything when it ends:

```sh pglite
npx --package=@electric-sql/pglite --package=@electric-sql/pglite-socket pglite-server --port=5433
```

```sh postgres
PBVEX_DATABASE_URL='postgres://postgres@127.0.0.1:5433/postgres?sslmode=disable' pbvex serve
```

It has one session for everybody. A query that waits holds up all others, and commands such as `pbvex superuser` only work while the server is stopped. So use it for development and tests only.

## Turso

**This is an experiment.** We have tried it with a libSQL server of our own, but not with the service of Turso.

```sh example
PBVEX_DATABASE_URL=libsql://NAME.turso.io PBVEX_DATABASE_TOKEN=TOKEN pbvex serve
```

Every step of a function is a request over the network, and only one mutation writes at a time. Turso ends transactions after a few seconds, so keep functions short. Other servers notice a change after about a second.

## Moving

`export` writes everything into one file: documents, accounts, deployments, jobs and stored files. `restore` fills an empty database from it. This moves an app from SQLite to Postgres:

```sh move
pbvex export chat.export --dir ./pb_data
PBVEX_DATABASE_URL=postgres://chat:PASSWORD@127.0.0.1/chat pbvex restore chat.export --dir ./pb_data_new
```

Stop the server first, so that nothing changes in between. Afterwards start it with the new address and the new directory, and keep the old directory until you are sure. The other direction works the same way.

If `restore` is interrupted, no server starts with that database. Empty it and try again. **The file has everybody's data and the keys that sign sessions**, so keep it as safe as the server.
