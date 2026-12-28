# Dashboard

Look at the data, the log and the accounts of a running server.

It is part of the server, at `/_/`. `npx pbvex dev` turns it on. A server that you start yourself only has it with `--admin-ui`.

Sign in with the email and password of an administrator, whom you create on the command line:

```sh
npx pbvex-server superuser create grace@example.com - --dir .pbvex/dev/local/pb_data
```

It asks for the password on its input. On a real server, the program is `pbvex`, and the directory that of your server.

| Page | What you can do there |
| --- | --- |
| Overview | See what is running, and the latest warnings and errors |
| Data | Read, filter, add, change and delete documents |
| Functions | See all functions, and run one with arguments of your choice, also as one of your accounts |
| Logs | Follow messages and the runs of functions |
| Jobs | See what is scheduled, start a schedule now, cancel a job or run it again |
| Files | See, open and delete stored files |
| Accounts | Add, change and delete accounts, sign them out, choose [who can sign in, and how](sign-in.md#who-can-sign-in-and-how), and change the texts of emails |
| Deployments | See what was uploaded, activate one, or go back to the one before |
| Settings | See what the server runs with. It is changed where the server is started |

What you change there is changed for real. Functions that you run there write to the same data as your app.

The log on this page is kept in memory and starts again with the server. The server also writes its log to the standard error output.

## Administrators

```sh
npx pbvex-server superuser update grace@example.com - --dir .pbvex/dev/local/pb_data
npx pbvex-server superuser delete grace@example.com --dir .pbvex/dev/local/pb_data
```

`update` changes the password, which also ends the sessions of that administrator.
