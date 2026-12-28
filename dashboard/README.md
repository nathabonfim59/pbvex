# Admin dashboard

A static page that the server gives out at `/_/`. `pnpm build` writes it to `build/`, and `scripts/embed.sh` puts that
into the program.

```sh
pnpm install
PBVEX_URL=http://127.0.0.1:8090 pnpm dev     # with a server that runs
pnpm check
pnpm build && pnpm test                      # needs agent-browser; uses the stand-in for the server in test/mock.mjs
node test/real.mjs SERVER_BINARY              # the same with a real server that has this build in it
pnpm mock                                    # the stand-in alone, to look around
```

Addresses live after the `#`, so there is one page and no fallback. The build has no fonts, pictures or scripts from
elsewhere, and its content security policy is in the page.
