---
name: pbvex-storage
description: Store and serve files and images in a PBVex app. Covers upload links, StorageId, kinds of download links (identity, capability, public), v.image fields, smaller versions, metadata, deleting, and keeping files in an S3 bucket.
---

# Files and images in a PBVex app

[Files](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/files.md) and [Images](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/images.md) have complete examples.

1. A mutation checks who calls and returns `ctx.storage.generateUploadUrl()`. The link works once.
2. The client sends the bytes there with `POST`, the type in `content-type` and the name in `x-upload-filename`, and gets a `storageId`. In 2.0.0, browsers refuse the header `x-upload-filename` when the page has another address than `--appUrl`, also with `npm run dev`, because the server doesn't allow it for other origins. Then leave it out and keep the name in your document.
3. Another mutation stores that id in a document.

**An id proves nothing.** It doesn't say who uploaded the file or who may see it. Take the document that has the id, check the caller against that, and only then call `getUrl`, `getMetadata` or `delete`.

## Which link

| `getUrl(id, { mode })` | Who can open it | For |
| --- | --- | --- |
| `identity`, the default | only the account that asked, with its token | requests by code. Not for `<img src>`, which sends no token |
| `capability` | everybody who has it, for a short time | private pictures and downloads in a page |
| `public` | everybody who has it, until the file is deleted | what may be public |

A link can't be taken back, except by deleting the file. Caches may keep a public file a little longer.

## Images

Declare them in the schema, with the sizes that the pages need, and make the upload link for that field:

```ts
photos: defineTable({
  image: v.image({ thumbs: ['96x96', '640x0'], mimeTypes: ['image/jpeg', 'image/png'] }),
}),
```

```ts
const link = await ctx.storage.generateUploadUrl({ table: 'photos', field: 'image' });
```

- Without `table` and `field` the upload is an ordinary file: its type isn't limited to images, and it has no smaller versions.
- Add `thumb=96x96` to the link for a smaller version. Use `new URL(link).searchParams.set('thumb', '96x96')`, because some links have a `?` already and others don't.
- Show smaller versions in lists, not the original.
- Sizes are fixed when an image is uploaded. A new size only works for new images, so old ones have to be uploaded again.

## Cleaning up

Delete the file in the same mutation as the document that has its id. The server doesn't know that nobody needs a file any more, also when an upload was never stored in a document.

## On the server

Limits for size, number and type are [options](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/configuration.md#files). Links start with `--appUrl`, so it has to be right. For a bucket, read [In a bucket](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/files.md#in-a-bucket): each server needs one of its own, and files don't move there by themselves.
