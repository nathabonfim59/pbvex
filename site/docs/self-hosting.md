# Self-hosting

Run the server on a machine of your own.

You need a Linux machine with systemd, a name that points to it, and a proxy for HTTPS. The program runs on any distribution, on x64 and ARM64. One app has one server with one data directory. For more, see [Databases](databases.md#several-servers).

## Install it

The program is `pbvex` in `pbvex_VERSION_linux_amd64.tar.gz`, or `arm64`, from the [releases](https://github.com/nathabonfim59/pbvex/releases). Put it in its place and make an account for it to run as:

```sh system
sudo install -m 755 pbvex /usr/local/bin/pbvex
sudo useradd --system --home-dir /var/lib/pbvex --shell /usr/sbin/nologin pbvex
```

```ini /etc/systemd/system/pbvex.service
[Unit]
Description=PBVex
Wants=network-online.target
After=network-online.target

[Service]
User=pbvex
StateDirectory=pbvex
StateDirectoryMode=0700
EnvironmentFile=-/etc/pbvex.env
ExecStart=/usr/local/bin/pbvex serve --http 127.0.0.1:8090 --dir /var/lib/pbvex --publicDir /var/lib/pbvex/public --appUrl https://app.example.com --trustedProxies 127.0.0.1
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Add `--admin-ui` to serve the [dashboard](dashboard.md) too.

Passwords for a mail server, a bucket or a database, and the [secrets](components.md#secrets) of your app belong into `/etc/pbvex.env`, which only root should be able to read.

```sh system
sudo systemctl daemon-reload
sudo systemctl enable --now pbvex
sudo -u pbvex pbvex superuser create you@example.com - --dir /var/lib/pbvex
```

The log is in the journal:

```sh system
sudo journalctl -u pbvex -n 20 --no-pager
```

## HTTPS

The server has no certificates. Put a proxy before it, such as Caddy, which gets them by itself:

```text /etc/caddy/Caddyfile
app.example.com {
	reverse_proxy 127.0.0.1:8090
}
```

```sh system
sudo systemctl reload caddy
curl https://app.example.com/api/health
```

```text output
API is healthy.
```

Two options have to fit the proxy:

- `--appUrl` is the address that people use. Links in emails and links to files start with it.
- `--trustedProxies` is the address that the proxy calls from. The server then believes what the proxy says about who is calling, in the header `X-Forwarded-For`. It needs that to count wrong passwords. Without it, all visitors count as one, and one of them who guesses passwords locks out the others. The server warns about that in its log. Name only your own proxies: whoever is on the list can claim any address.

With another proxy, make sure that it adds to `X-Forwarded-For`, passes on answers at once instead of collecting them, because live queries are one long answer, and accepts uploads as large as your files.

## Upload your app

On your own computer, get a token with the password of an administrator. It is valid for a day.

```sh remote
curl -s https://app.example.com/api/collections/_superusers/auth-with-password --json '{"identity": "you@example.com", "password": "correct horse battery"}'
```

Then upload with the `token` from the answer:

```sh remote
PBVEX_TOKEN=TOKEN npx pbvex deploy --url https://app.example.com
```

[Command line](command-line.md#servers) shows how to give the server a name. If your app has pages, put their build into `/var/lib/pbvex/public`, and the server shows them at `/`.

The new version is active at once, and open pages move to it. `npx pbvex rollback` goes back to the one before.

## The processes

A running server is several processes of the same program. `ps` shows all but the first as `/proc/self/exe`:

- **`pbvex serve`** is the guard. It starts the server and starts it again if a fault ends it, usually within a fraction of a second. Requests that were running are lost.
- **`serve-guarded`** is the server.
- **`engine`** runs functions and reads images, one thing at a time. There are as many as are needed at once, and those that nobody used for half a minute end. A fault in one fails one call, and the others go on. An engine has no access to the database, the keys or the environment of the server. One function can use 256 MiB of memory.

Stop the server through systemd or by ending the guard. If eight faults follow each other soon after starting, the guard gives up, and systemd takes over after five seconds.

## A new version of the server

Make a [backup](backups.md), replace the program and restart:

```sh system
sudo install -m 755 pbvex /usr/local/bin/pbvex
sudo systemctl restart pbvex
```

From version 0.7 and before, see [Upgrading](upgrading.md).
