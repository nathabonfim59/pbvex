---
name: pbvex-deployment
description: Guide somebody step by step through a first PBVex server, on their machine or a real one. Covers systemd, HTTPS with a proxy, an administrator, options and secrets, the first deploy, checks, backups and going back.
---

# A first PBVex server

Go through this with the person, one step at a time. First look at what is there: `npx pbvex --version`, `pbvex/pbvex.config.ts`, and what runs on the machine. Keep a list of what is done and what they have to do.

- **Never ask for passwords, tokens or keys in the chat**, and don't print them. The person puts them into their shell or a file, and you check only that they are there.
- Ask before you change a machine: `sudo`, DNS, a firewall, a restart, and the first `deploy`.

## On their machine

`npx pbvex dev` is all: a server, an upload after each change, and the dashboard at `/_/`. The data is in `.pbvex/dev`. [Getting started](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/getting-started.md) begins at an empty directory.

## On a real machine

Follow [Self-hosting](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/self-hosting.md), whose commands are tested. Don't write a unit or proxy file from memory.

1. **Decide.** The name of the site, the machine (Linux with systemd, x64 or ARM64), who runs DNS and the proxy. One app has one server with one data directory. SQLite is built in and right for most; [Databases](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/databases.md) has the others.
2. **Install** the program, and run it with systemd as an account of its own.
3. **Set the options.** `--appUrl` is the public address: links in emails and to files start with it. `--trustedProxies` is the address of the proxy: without it, one person who guesses passwords locks out everybody. [Configuration](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/configuration.md) has all of them.
4. **Secrets** go into `/etc/pbvex.env`, which only root can read: mail server, bucket, database, and those of [components](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/components.md#secrets).
5. **HTTPS** comes from a proxy. It must pass on answers at once, because live queries are one long answer, and accept uploads.
6. **Make an administrator** with `pbvex superuser create EMAIL -`. It reads the password from the input.
7. **Upload the app** with the token of that administrator, which is valid for a day:

   ```sh
   PBVEX_PRODUCTION_TOKEN=… npx pbvex deploy --target production
   ```

   `production` is a name in `pbvex/pbvex.config.ts`, with an address and no secrets.

## Check it

- `curl https://app.example.com/api/health`
- A query and a mutation from the real page, and a live query that changes in a second window. That shows whether the proxy holds back the stream.
- Signing in, and an email if the app sends any
- A file and a scheduled function, if the app has them
- Who can sign up: at first everybody. [Close it](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/sign-in.md#who-can-sign-in-and-how) if that isn't wanted.
- The log: `sudo journalctl -u pbvex`. It warns about a proxy that it doesn't trust.

## Before people use it

- Make a [backup](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/backups.md) and restore it once, into another place.
- Show how to go back: `npx pbvex rollback --target production` returns to the deployment before and runs the `down` functions. It doesn't undo emails, calls to other services or deleted data.
- Leave them a list with the address, the data directory, the names of the secrets without values, where backups are, and what is still open.

For everything afterwards there is the skill `pbvex-operations`.
