# Upgrading from 0.7

Move an app from the PBVex that was built on PocketBase.

Up to version 0.7.1 the server was built on PocketBase. From 2.0.0 it is a new program without it. Your functions, the schema and the client packages stay as they are.

## The packages

Keep all packages on the same version:

```sh upgrade
npm install --save-dev pbvex@latest
npm install @pbvex/client@latest
npx pbvex typecheck
```

`typecheck` may find mistakes that it didn't see before, since functions of components now know the types of their arguments.

New projects also have a `tsconfig.json` for functions alone. Add it to yours. Then `URL`, `crypto` and the like have types there, and `typecheck` looks at the functions even if the configuration of your project leaves them out:

```json pbvex/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "types": ["pbvex/globals"],
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["**/*.ts"],
  "exclude": ["**/*.test.ts"]
}
```

## The data

The new server doesn't open a directory of the old one. Stop the old server, and copy the data into a new directory. The old one is only read:

```sh import
npx pbvex-server import ./pb_data --dir ./pb_data_new
npx pbvex-server serve --dir ./pb_data_new
```

This copies accounts, documents, deployments, jobs and stored files. Read what it prints: it names what it couldn't take along. On your own machine you can delete `.pbvex/dev` instead, and start empty.

To go on with [Postgres](databases.md#moving), import first and move then.

## What is gone

- **The dashboard of PocketBase.** There is [another one](dashboard.md), which is off unless you turn it on.
- **Collections of PocketBase**, with their API and their rules. Accounts are still there, at the same addresses.
- **Hooks and migrations of PocketBase.** What is in `pbvex/pocketbaseMigrations` doesn't run any more. Use [functions](functions.md), and [migrations](schema.md#changes-that-dont) of the schema.
- **Most sites to sign in with.** There are Google, Microsoft, GitHub, Discord and OpenID Connect.
- **Certificates.** Put a [proxy](self-hosting.md#https) before the server. It listens on IPv4 only.
- **Some machines.** There is no program for Linux on 32-bit ARM, s390x or ppc64le, nor for Windows on ARM. macOS has to be version 15 or later.
- **Go.** The server can't be built into a program of your own.

## What is new

- `npx pbvex rollback` goes back to the deployment before.
- [Postgres, PGlite and Turso](databases.md) can keep the data.
- `export` and `restore` make [backups](backups.md) while the server runs.
- The programs for Linux run on any distribution.
