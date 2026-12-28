# @pbvex/server

The self-contained PBVex backend distribution for npm. The package contains
the server for Linux (x64, arm64), macOS (arm64, x64), and Windows (x64), and selects the binary matching the current
Node.js platform and architecture at runtime.

Most users install `pbvex`, which depends on this package and exposes
`pbvex serve` and `pbvex dev`. For a server-only npm installation:

```bash
npm install --global @pbvex/server
pbvex-server serve --http 127.0.0.1:8090
```

`pbvex-server --help` lists all commands, such as `superuser create` and `import`,
which copies the data of version 0.7.1 or older.

Standalone release archives remain available for hosts that do not use npm.
