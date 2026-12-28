# Files

Uploads and downloads, on the disk or in a bucket.

A file goes in three steps: a mutation makes an upload link, the client sends the file there, and you store the id that comes back.

```ts pbvex/files.ts
import type { StorageId } from 'pbvex/server';
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const uploadLink = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const link = query({
  args: { id: v.string() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => ctx.storage.getUrl(args.id as StorageId, { mode: 'capability' }),
});
```

```ts upload.ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');

const answer = await fetch(await client.mutation(api.files.uploadLink), {
  method: 'POST',
  headers: { 'content-type': 'text/plain', 'x-upload-filename': 'note.txt' },
  body: 'some text',
});
const { storageId } = await answer.json();

const link = await client.query(api.files.link, { id: storageId });
console.log(await (await fetch(link!)).text());
```

```sh
node upload.ts
```

```text output
some text
```

An upload link works once, for an hour. `getUrl` gives three kinds of links:

| `mode` | Who can use it |
| --- | --- |
| `identity`, the default | only the account that asked, for 15 minutes |
| `capability` | everybody who has it, for 15 minutes |
| `public` | everybody who has it, until the file is deleted |

`getUrl` doesn't know who may see what. Check that in your function before you return a link. Links start with the address in `--appUrl`, so set it on a real server.

The server finds out the type of a file from what is in it. To limit types and sizes, see [Configuration](configuration.md). For pictures, there are [Images](images.md).

`ctx.storage.getMetadata(id)` gives the name, the type and the size, and `ctx.storage.delete(id)` deletes the file. Its links stop working at once, and about a second later it is gone from the disk or the bucket and no longer counts for `--storageMaxFiles`. Do that when you delete the document that has the id: the server doesn't know that nobody needs the file any more.

## In a bucket

Files are in the `files` directory of the data directory, unless you name a bucket that speaks the S3 protocol. Put the settings into the environment of the server, for example with this file:

```ini bucket.env
PBVEX_HOST_STORAGE_S3_ENABLED=true
PBVEX_HOST_STORAGE_S3_BUCKET=my-app-files
PBVEX_HOST_STORAGE_S3_REGION=eu-central-1
PBVEX_HOST_STORAGE_S3_ENDPOINT=https://s3.eu-central-1.amazonaws.com
PBVEX_HOST_STORAGE_S3_ACCESS_KEY=…
PBVEX_HOST_STORAGE_S3_SECRET=…
```

For Cloudflare R2, the region is `auto` and the endpoint is `https://ACCOUNT_ID.r2.cloudflarestorage.com`. Some other services need `PBVEX_HOST_STORAGE_S3_FORCE_PATH_STYLE=true`, which puts the name of the bucket after the address instead of before it.

We have tried this with [Garage](https://garagehq.deuxfleurs.fr), but not yet with Amazon or Cloudflare.

- **Give each server a bucket of its own**, also a copy of your server that you start for a test. The object `storage/.pbvex-server` says which data directory the bucket belongs to. A server with another data directory, or a second one with a copy of the same, says so in its log and then deletes no files from the bucket. Servers look for others once a minute. For that reason, one that starts on a bucket already in use, also after a restart, deletes nothing for the first two and a half minutes. When the copy is gone, restart your server so that it deletes files again.
- If the server that the bucket belonged to is gone for good, delete `storage/.pbvex-server`. The next server then takes the bucket.
- An upload that is cut off can leave its bytes in the bucket. The server doesn't delete files that its database doesn't know, because they could be somebody else's. It says in its log how many there are.
- Files don't move by themselves. Those from before you changed the setting can't be opened afterwards. To take them along, `export` and `restore` as in [Databases](databases.md#moving).
- Clients never talk to the bucket. Uploads and downloads go through the server.
