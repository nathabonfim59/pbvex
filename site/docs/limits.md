# Limits

How long, how much and how many.

These are fixed unless the table names an option.

| Functions | Limit |
| --- | --- |
| Time | 30 seconds. `--queryTimeout` changes it, up to 100 |
| Memory | 256 MiB |
| Arguments, and result | 1 MiB each |
| Calls inside a call | 8 deep, 64 in total |
| Entries of one list or object | 1,024 |
| Data for one call of `crypto.subtle` | 4 MiB |
| Uploaded code | 64 MiB |
| Deployments that are kept | the active one and the last 10 |

| Data | Limit |
| --- | --- |
| Document | 1 MiB |
| Documents from one `take`, `collect` or page | 1,024 |
| Tables | 64, each with 256 fields and 64 indexes |
| Fields of an index | 16 |
| Migrations in one deployment | 10,000 documents and 64 MiB |

| Live queries | Limit |
| --- | --- |
| Connections | 1,000, and 100 from one address without signing in |
| Queries on one connection | 1,000 |

| Scheduling | Limit |
| --- | --- |
| Schedules in `crons.ts` | 64, at most one run a minute each |
| Furthest time | 5 years with `runAfter`, 100 with `runAt` |
| Tries | 5 |
| Jobs at the same time | 5 |

| Other services | Limit |
| --- | --- |
| Request, and answer | 1 MiB, and 4 MiB |
| Time | 10 seconds, or up to 30 with `timeoutMs` |
| Receivers of one email | 50 |

| Files | Limit |
| --- | --- |
| Size | 64 MiB. `--storageMaxFileSize` changes it, up to 1 GiB |
| Number | no limit. `--storageMaxFiles` sets one |
| Image | 32 million pixels, 16,384 on a side |
| Smaller versions of an image | 16 |

With SQLite there is one server, with one data directory. For more than one, see [Databases](databases.md#several-servers).
