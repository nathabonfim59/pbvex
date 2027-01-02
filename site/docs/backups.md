# Backups

Write everything into one file while the server runs.

```sh system
sudo -u pbvex pbvex export /var/lib/pbvex/backup.export --dir /var/lib/pbvex
```

The file has the database at one moment and all stored files, also those in a bucket. It is new each time: `export` doesn't write over an old one. If somebody deletes a file while it runs, it can fail. Then try again.

It has everybody's data, the hashes of their passwords and the keys that sign sessions. Move it to another machine, and keep it as safe as the server.

With [another database](databases.md), `export` needs its address too. With Turso, and with SQLite on Windows, stop the server first.

## Going back to one

A backup goes into an empty place, so move the old directory away first:

```sh system
sudo systemctl stop pbvex
sudo mv /var/lib/pbvex /var/lib/pbvex.old
sudo install -d -o pbvex -g pbvex -m 700 /var/lib/pbvex
sudo mv /var/lib/pbvex.old/backup.export /var/lib/pbvex/
sudo -u pbvex pbvex restore /var/lib/pbvex/backup.export --dir /var/lib/pbvex
sudo systemctl start pbvex
```

Try this before you need it. Delete `/var/lib/pbvex.old` when everything is there. The pages in `public` aren't part of a backup: put them back from your build.

With a bucket, `restore` wants an empty one.

## A second server from a copy

A server for tests can start with the data of the real one. Restore a backup into another directory, and **detach** the copy before it runs for the first time:

```sh system
sudo install -d -o pbvex -g pbvex -m 700 /var/lib/pbvex-staging
sudo -u pbvex pbvex restore /var/lib/pbvex/backup.export --dir /var/lib/pbvex-staging
sudo -u pbvex pbvex detach --dir /var/lib/pbvex-staging
sudo -u pbvex pbvex superuser create you@example.com - --dir /var/lib/pbvex-staging
```

Without that, sessions of one server are good on the other, and both run the same jobs. With [another database](databases.md), all three commands need the address of the copy. `detach` changes the copy:

- All sessions and signed links to files end, and new ones are only good on this server.
- Jobs that wait are removed, and [schedules](scheduling.md#on-a-calendar) are off. `pbvex crons on --dir DIR` or the Jobs page of the dashboard turns them on.
- The administrators are removed, so make a new one. They sign in with a password alone.
- Signing in through other sites is off, and their client secrets are removed.

Documents, files, accounts with their passwords and the code stay, so keep the copy as safe as the original. Give it its own port and `--appUrl`, its own bucket if you use one, and its own secrets: with those of the original, its functions send real mails and charge real cards.

Don't detach when you move a server or bring one back. There the sessions and jobs should go on.

## Copying the directory

You can also stop the server and copy its whole directory. While it runs, a copy of `pbvex.db` alone isn't complete. A bucket then needs a backup of its own, taken after that of the database.
