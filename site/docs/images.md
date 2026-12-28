# Images

Accept only images, and serve smaller versions of them.

An image is a [file](files.md) whose field in the schema says what is allowed. Add a table:

```ts pbvex/schema.ts#tables
  photos: defineTable({
    image: v.image({
      thumbs: ['96x96', '320x240f'],
      mimeTypes: ['image/jpeg', 'image/png'],
    }),
  }),
```

The upload link is made for that field. `thumb` in a link asks for a smaller version:

```ts pbvex/photos.ts
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const uploadLink = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => ctx.storage.generateUploadUrl({ table: 'photos', field: 'image' }),
});

export const add = mutation({
  args: { image: v.image() },
  returns: v.id('photos'),
  handler: async (ctx, args) => ctx.db.insert('photos', args),
});

export const small = query({
  args: { id: v.id('photos') },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const photo = await ctx.db.get(args.id);
    const link = photo && (await ctx.storage.getUrl(photo.image, { mode: 'capability' }));
    return link && `${link}&thumb=320x240f`;
  },
});
```

This uploads `picture.png`, which can be any picture of yours:

```ts photo.ts
import { readFile } from 'node:fs/promises';
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');

const answer = await fetch(await client.mutation(api.photos.uploadLink), {
  method: 'POST',
  headers: { 'content-type': 'image/png', 'x-upload-filename': 'picture.png' },
  body: await readFile('picture.png'),
});
const { storageId, metadata } = await answer.json();
console.log(`${metadata.width} x ${metadata.height}`);

const id = await client.mutation(api.photos.add, { image: storageId });
const small = await fetch((await client.query(api.photos.small, { id }))!);
console.log(small.status, small.headers.get('content-type'));
```

```sh
node photo.ts
```

```text output
200 image/png
```

The server looks at the bytes, not at the name: what isn't an allowed image is refused. It makes a smaller version when somebody first asks for it, and keeps it. Only the sizes in `thumbs` exist, at most 16 of them:

| Size | Result |
| --- | --- |
| `320x240` | cut to exactly this size, from the middle |
| `320x240t`, `320x240b` | the same, from the top or the bottom |
| `320x240f` | the whole picture, inside this size |
| `320x0`, `0x240` | this width or height, and the other to match |

A `public` link has nothing behind a `?` yet, so there it is `?thumb=` instead of `&thumb=`.

- JPEG and GIF keep their type, and other images become PNG. Of a moving picture, the smaller version shows the first frame.
- An image may have up to 32 million pixels, and up to 16,384 on a side.
- Allowed types are `image/jpeg`, `image/png`, `image/gif` and `image/webp`.
- The sizes are fixed when the image is uploaded. A size that you add later only works for new images.
