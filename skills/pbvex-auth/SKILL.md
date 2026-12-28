---
name: pbvex-auth
description: Add or debug accounts in a PBVex app. Covers sign-up, password, code by email, second step (MFA), Google, GitHub, Discord, Microsoft and OpenID Connect, confirming addresses, password reset, sessions in the client, server rendering, and who is calling a function. Not for the token that deploys an app.
---

# Accounts in a PBVex app

Every server has a group of accounts called `users`. [Sign-in](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/sign-in.md) has everything with examples, and [Permissions](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/permissions.md) what functions do with it.

```ts
const users = client.auth.collection('users');
await users.create({ email, password, passwordConfirm: password });
await users.authWithPassword(email, password);
```

`create` doesn't sign in. After signing in, the client keeps the session and sends it with every call, and live queries change to the new account.

## In functions

`ctx.auth.getUserIdentity()` gives `null` or who calls. Store `tokenIdentifier`, not the email. **Being signed in is not a permission**: anybody can sign up until somebody closes it. Look at `emailVerified` if an address has to belong to the person. `ctx.auth.accountExists(tokenIdentifier)` says whether a stored account is still there: what the app stored about somebody stays when the account is deleted.

Throw `ApplicationError('unauthorized', {})` when nobody is signed in, and `forbidden` when somebody is, but may not.

## In the client

- `client.authStore.record` is the account or `null`, `onChange` tells about changes, and `clear()` signs out.
- In a browser the session is in `localStorage`, elsewhere in memory. On a server that renders pages, make a new `Client` for each request, with `authStore: new AuthStore()`. A shared one mixes up sessions.
- Errors are `AuthApiError`, with `status` and `response`. A `429` means too many tries: show how long to wait, and don't try again by yourself.
- With a second step on, the first way fails with `error.response.mfaId`. Pass that to a second, different way.
- Call `authWithOAuth2({ provider })` directly in the click, or the browser blocks the window.

## What to get right

- Who can sign up and how is a setting of the server, in the [dashboard](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/dashboard.md) or its API: [Who can sign in](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/sign-in.md#who-can-sign-in-and-how). It isn't part of the code in `pbvex/`.
- Emails need a mail server. Without one, the server only writes that into its log.
- A page of your own for the link that confirms an address must wait for the person, and send the password too: `confirmVerification(token, { body: { password } })`. [Why](https://github.com/nathabonfim59/pbvex/blob/master/site/docs/sign-in.md#confirming-an-email-address).
- Asking for a password reset or a confirmation succeeds for unknown addresses too. Don't tell people whether an account exists.
- Microsoft never says that it checked an address, so it can't open an account that already has it. Other sites haven't been tried against the real services yet.
- Behind a proxy the server needs `--trustedProxies`. Otherwise one person who guesses passwords locks out the others.

The token of an administrator can deploy, and read everything. It never belongs into a client or a page.
