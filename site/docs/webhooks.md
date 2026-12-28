# Webhooks

Take requests from services that sign them, and turn away everybody else's.

Anybody can call an [`httpAction`](functions.md#http). So services such as GitHub, Stripe and Slack sign what they send, with a secret that only they and you know. The signature is an HMAC. Check it with `crypto.subtle` before you believe anything in the request.

The secret belongs into the environment of the server, which only [components](components.md#secrets) can read. This one checks signatures:

```ts pbvex/components/hooks/component.ts
import { defineComponent, defineComponentFns } from 'pbvex/server';

export const hooks = defineComponent({
  modulePaths: ['functions.ts'],
  env: {
    GITHUB: { type: 'envVar', name: 'GITHUB_WEBHOOK_SECRET' },
    STRIPE: { type: 'envVar', name: 'STRIPE_WEBHOOK_SECRET' },
  },
});

export const fns = defineComponentFns(hooks);
```

```ts pbvex/components/hooks/functions.ts
import { fns } from './component';
import { v } from 'pbvex/values';

async function isSigned(secret: string, signature: string, data: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(signature.match(/[0-9a-f]{2}/g) ?? [], (pair) => parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', key, bytes, data);
}

export const fromGitHub = fns.internalQuery({
  args: { header: v.string(), body: v.bytes() },
  returns: v.boolean(),
  handler: async (ctx, { header, body }) => header.startsWith('sha256=') && isSigned(ctx.env.GITHUB, header.slice(7), new Uint8Array(body)),
});

export const fromStripe = fns.internalQuery({
  args: { header: v.string(), body: v.bytes() },
  returns: v.boolean(),
  handler: async (ctx, { header, body }) => {
    // The header is like t=1700000000,v1=5257a8...,v1=9f2c41...
    const parts = header.split(',').map((part) => part.trim().split('='));
    const time = parts.find(([name]) => name === 't')?.[1] ?? '';
    if (!(Math.abs(Date.now() / 1000 - Number(time)) < 300)) return false;
    const start = new TextEncoder().encode(`${time}.`);
    const data = new Uint8Array(start.length + body.byteLength);
    data.set(start);
    data.set(new Uint8Array(body), start.length);
    for (const [name, signature] of parts) {
      if (name === 'v1' && (await isSigned(ctx.env.STRIPE, signature ?? '', data))) return true;
    }
    return false;
  },
});
```

`verify` takes as long for a signature that is almost right as for one that is all wrong. Comparing two texts with `===` doesn't, and that can help somebody who guesses.

Mount it in `pbvex/app.ts`, next to the components that you have:

```ts pbvex/app.ts
import { defineApp, mount } from 'pbvex/server';
import { hooks } from './components/hooks/component';

export default defineApp({ components: [mount(hooks, 'hooks')] });
```

Keep the events in a table, by the id that the service gave them. The same one can come twice: Stripe sends it again when it got no good answer, and at GitHub you can press a button for that.

```ts pbvex/schema.ts#tables
  events: defineTable({
    service: v.string(),
    event: v.string(),
    text: v.string(),
  }).index('by_event', ['service', 'event']),
```

```ts pbvex/events.ts
import { internalMutation } from './_generated/server';
import { v } from 'pbvex/values';

export const save = internalMutation({
  args: { service: v.string(), event: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    const known = await ctx.db
      .query('events')
      .withIndex('by_event', (q) => q.eq('service', args.service).eq('event', args.event))
      .first();
    if (!known) await ctx.db.insert('events', args);
  },
});
```

**It has to be an [internal function](functions.md#internal-functions).** Clients could call a public one without any signature.

These are the addresses that the services call:

```ts pbvex/webhooks.ts
import { Response } from 'pbvex/server';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';

export const github = httpAction({
  route: { method: 'POST', path: 'webhooks/github' },
  handler: async (ctx, request) => {
    const header = request.headers.get('x-hub-signature-256') ?? '';
    const body = await request.arrayBuffer();
    if (!(await ctx.runQuery(internal.components.hooks.functions.fromGitHub, { header, body }))) {
      return new Response('wrong signature', { status: 401 });
    }
    if (request.headers.get('x-github-event') === 'star') {
      const { action, sender } = JSON.parse(new TextDecoder().decode(body));
      const event = request.headers.get('x-github-delivery') ?? '';
      await ctx.runMutation(internal.events.save, { service: 'github', event, text: `star ${action} by ${sender.login}` });
    }
    return new Response('ok');
  },
});

export const stripe = httpAction({
  route: { method: 'POST', path: 'webhooks/stripe' },
  handler: async (ctx, request) => {
    const header = request.headers.get('stripe-signature') ?? '';
    const body = await request.arrayBuffer();
    if (!(await ctx.runQuery(internal.components.hooks.functions.fromStripe, { header, body }))) {
      return new Response('wrong signature', { status: 401 });
    }
    const { id, type } = JSON.parse(new TextDecoder().decode(body));
    await ctx.runMutation(internal.events.save, { service: 'stripe', event: id, text: type });
    return new Response('ok');
  },
});
```

A signature is about the bytes that were sent, so read them with `arrayBuffer()` and parse them afterwards. Writing parsed JSON again gives other bytes.

Start the server with the secrets. On a real server they go into `/etc/pbvex.env`, as [Self-hosting](self-hosting.md) shows.

```sh server
GITHUB_WEBHOOK_SECRET=only-for-tests STRIPE_WEBHOOK_SECRET=whsec_only-for-tests npx pbvex dev
```

You can sign a request yourself to try it:

```sh
BODY='{"action":"created","sender":{"login":"ada"}}'
SIGNATURE=$(printf %s "$BODY" | openssl dgst -sha256 -hmac only-for-tests | sed 's/.* //')
curl -s http://127.0.0.1:8090/api/pbvex/webhooks/github \
  -H 'x-github-event: star' -H 'x-github-delivery: 1' -H "x-hub-signature-256: sha256=$SIGNATURE" --data-raw "$BODY"
```

```text output
ok
```

With a wrong signature, it is refused:

```sh
curl -s http://127.0.0.1:8090/api/pbvex/webhooks/github -H "x-hub-signature-256: sha256=$(printf %064d 0)" --data-raw '{"action":"deleted"}'
```

```text output
wrong signature
```

## What to know about a service

- **What it sends.** GitHub can send JSON or a form. This page needs `application/json`, which you choose when you add the webhook. The first event is a `ping`, to see whether you answer.
- **What it signs.** GitHub signs the body alone. Stripe signs the time, a dot and the body, and Slack `v0:`, the time from `x-slack-request-timestamp`, a colon and the body, with the result in `x-slack-signature` after `v0=`.
- **Old requests.** Somebody who gets hold of a signed request can send it again. If the time is signed, refuse what is older than a few minutes, as above. GitHub signs no time and no headers, so there the same body can come again under another id.
- **Size.** A body can have 1 MiB. Handed on to another function, as here, it takes up a third more, so 750 KB is the most. Above that the service gets a `500`.

## What crypto.subtle can do

It is a part of the standard Web Crypto, and works in every function:

- `digest` with SHA-1, SHA-256, SHA-384 and SHA-512
- `importKey` of `raw` keys, `sign` and `verify` for HMAC with these hashes

Everything else fails with a `NotSupportedError`. Use SHA-1 only for services that know nothing better.

Hashes are fast on purpose, so they are not for keeping passwords. [Sign-in](sign-in.md) does that for you.
