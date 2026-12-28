# Command line

What `npx pbvex` can do, and how it knows the server.

| Command | What it does |
| --- | --- |
| `init` | Makes `pbvex/`, and adds to `package.json` and `.gitignore`. `--no-scripts` leaves out the scripts |
| `dev` | Starts a server on your machine, and uploads after each change. `--no-backend` uses a server that already runs |
| `codegen` | Writes `pbvex/_generated`. `dev`, `build` and `deploy` do that too |
| `typecheck` | Checks the types in `pbvex/`, with the `tsconfig.json` there |
| `build` | Writes what would be uploaded to `.pbvex/dist/artifact.json`. `--check` only checks it |
| `deploy` | Builds, uploads and activates |
| `rollback` | Goes back to the deployment before |
| `migrations create`, `migrations plan` | Make a [migration](schema.md#changes-that-dont), and show what a deployment would change |
| `serve` | Starts the server that comes with the package |

`npx pbvex-server` is that server itself, for example to make an administrator on your machine:

```sh
npx pbvex-server superuser create ada@example.com - --dir .pbvex/dev/local/pb_data
```

It asks for the password on its input.

## Servers

`pbvex/pbvex.config.ts` names your servers. It can only have plain values:

```ts pbvex/pbvex.config.ts
export default {
  project: 'chat',
  defaultTarget: 'local',
  targets: {
    local: { url: 'http://127.0.0.1:8090' },
    production: { url: 'https://app.example.com' },
  },
};
```

`--target production` chooses one, and `--url` uses another address. `dev` reads this file when it starts, so start it again after a change.

## Tokens

`dev` needs none, and while it runs, neither do the other commands for its server. For other servers you need the token of an administrator: [Self-hosting](self-hosting.md#upload-your-app) shows how to get one. The command line takes the first of these:

1. `--token`, which other users of your machine can see
2. for the local target, the one that a running `dev` leaves in `.pbvex/dev`. Only you can read it, and it ends with `dev`
3. `PBVEX_PRODUCTION_TOKEN`, with the name of the target
4. `PBVEX_TOKEN`
5. `.pbvex/credentials.json`, as `{ "production": { "token": "…" } }`. `init` keeps `.pbvex` out of Git

## What to put into Git

Commit `pbvex/`, with `_generated` and `migrations`. Then the types are there after a clone.
