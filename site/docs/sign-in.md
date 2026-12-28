# Sign-in

Accounts, and how functions know who calls.

Every server has a group of accounts called `users`. The client creates accounts, signs in, and from then on sends who it is with every call.

```ts pbvex/me.ts
import { ApplicationError } from 'pbvex/server';
import { query } from './_generated/server';

export const whoAmI = query({
  args: {},
  handler: async (ctx) => {
    const who = await ctx.auth.getUserIdentity();
    if (!who) throw new ApplicationError('unauthorized', {});
    return { id: who.tokenIdentifier, email: who.email };
  },
});
```

```ts account.ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');
const users = client.auth.collection('users');

const password = 'correct horse battery';
await users.create({ email: 'ada@example.com', password, passwordConfirm: password });
await users.authWithPassword('ada@example.com', password);

console.log(await client.query(api.me.whoAmI));
```

```sh
node account.ts
```

```text output
email: 'ada@example.com'
```

Anybody can create an account in `users`, until you [close that](#who-can-sign-in-and-how). Signing in works before the email is confirmed. **A function that doesn't check who calls works for everybody**: see [Permissions](permissions.md).

`tokenIdentifier` is unique for each account and never changes, so store that. `subject` is the id of the account inside its group. `emailVerified` says whether the email is confirmed.

In a browser the client keeps the session in `localStorage`. `client.authStore.clear()` signs out.

## Emails

Confirming an email and resetting a password need a mail server. Without one, the server can't send them and says so only in its log.

```ini mail.env
PBVEX_APP_NAME=Chat
PBVEX_SMTP_HOST=smtp.example.com
PBVEX_SMTP_PORT=587
PBVEX_SMTP_USERNAME=chat
PBVEX_SMTP_PASSWORD=…
PBVEX_SMTP_SENDER_ADDRESS=chat@example.com
```

To try it on your machine, give these variables to `pbvex dev`:

```sh example
set -a; . ./mail.env; set +a
npx pbvex dev
```

```ts example
await users.requestVerification('ada@example.com');
await users.requestPasswordReset('ada@example.com');
```

The links in these emails lead to `/_/` at the server's `--appUrl`, where a small page does the rest. To have a page of your own, put it at `_/index.html` in `--publicDir`. It gets the address `/_/#/auth/confirm-verification/TOKEN`, or the same with `confirm-password-reset` or `confirm-email-change`, and passes the token on with `confirmVerification` ([with the password](#confirming-an-email-address)), `confirmPasswordReset` or `confirmEmailChange` of the client. With `--admin-ui`, the page of the dashboard comes first.

You can change the texts of the emails, and where their links lead, in the [dashboard](dashboard.md) under Accounts.

Port 465 uses TLS from the start. Other ports switch to TLS if the mail server offers it.

## Who can sign in, and how

At first anybody can create an account and sign in with a password. To change that, open Accounts in the [dashboard](dashboard.md) and choose Sign-in, or use its API with the [token of an administrator](self-hosting.md#upload-your-app):

```sh admin
curl -X PATCH http://127.0.0.1:8090/api/pbvex/admin/groups/users \
  -H "Authorization: Bearer $TOKEN" --json '{"settings": {"signUp": "closed", "otp": {"enabled": true}}}'
```

What you leave out stays as it is, and a restart isn't needed.

| Setting | Meaning |
| --- | --- |
| `signUp` | `open` lets anybody create an account, `closed` only administrators |
| `selfDelete` | `true` lets people delete their own account, `false` only administrators. What your app stored about them stays either way |
| `password.enabled` | Sign in with a password |
| `otp.enabled`, `duration`, `length` | Sign in with a code by email, how many seconds it works, and its digits, at least 6 |
| `mfa.enabled`, `duration` | Ask for a second, different way of signing in, within this many seconds |
| `oauth2.enabled`, `providers` | Sign in with an account at another site |

With sign-up closed, neither codes nor other sites create accounts. The server refuses settings that nobody could sign in with.

## Confirming an email address

Anybody can sign up with somebody else's address. So the page of the server confirms nothing when somebody opens the link. It asks for the password of the account, which the owner of the address doesn't know, and says to close the page if you didn't create the account. Where people can't sign in with a password, it only has a button.

A page of your own should do the same: wait for the person, and send the password too.

```ts example
await users.confirmVerification(token, { body: { password } });
```

A wrong password is refused, and the link can be used again. **Without `password`, the link alone is enough**, so leave it out only for accounts that have none.

Resetting the password by email confirms the address too, because only its owner gets that email. It also ends the old password, all sessions and the links to other sites.

## Codes by email

They need a mail server.

```ts code
const { otpId } = await users.requestOTP('ada@example.com');
// The code is what the person types in from the email.
await users.authWithOTP(otpId, code);
```

The first code also confirms the email. **If the email wasn't confirmed before, the password of the account stops working then**, because somebody else could have set it. The person can choose a new one with `requestPasswordReset`. Signing in with another site does the same. When a second step is on, a code leaves the password as it is.

## A second step

When two ways are needed, the first one fails with an `mfaId`, and the second one takes it:

```ts mfa
try {
  await users.authWithPassword('ada@example.com', password);
} catch (error) {
  const mfaId = error.response?.mfaId;
  if (!mfaId) throw error;
  const { otpId } = await users.requestOTP('ada@example.com');
  await users.authWithOTP(otpId, code, { mfaId });
}
```

Administrators always keep their password, and their second step has to be a code by email. If the emails don't arrive, this turns the second step off:

```sh
npx pbvex-server superuser password-only --dir .pbvex/dev/local/pb_data
```

## Other sites

The server knows `google`, `microsoft`, `github`, `discord`, and OpenID Connect as `oidc`, `oidc2` and `oidc3`. **It hasn't been tried against the real services yet.**

Register your app at the site, with the address of your server and `/api/oauth2-redirect` as the address to come back to. Then add the site in the dashboard, or in `oauth2.providers` as `{"name", "clientId", "clientSecret"}`. OpenID Connect also needs `authURL`, `tokenURL` and `userInfoURL`, and can have a `displayName`. The list replaces the one before. The server never shows a `clientSecret` again: leave it out to keep it.

In a browser, this opens the site in a window of its own:

```ts example
await users.authWithOAuth2({ provider: 'google' });
```

The window starts at a page of your server, which goes on to the site by itself. If no app opened the page, it asks first. Then somebody may have sent you the link to get into your account: don't go on.

With `urlCallback`, an app can open the address in a separate browser. There the person presses a button on that page. The PocketBase JavaScript SDK opens the site without this page. That only works in a window that a page opened, and not with sites that cut the connection between the two windows.

When somebody comes from another site with an address that already has an account, it depends on whether the site says that it checked the address:

- If it does, the person gets into that account.
- If not, the sign-in fails, unless the person linked the site before, by using it while signed in. Microsoft never says it. If the address is new, the person gets an account with an unconfirmed address.
- Administrators have to link a site first, by signing in to it with their administrator's token.

After a password reset by email, sites that check addresses link themselves again when the person uses them. The person can link the others again while signed in.

## Wrong passwords

After ten wrong passwords in five minutes for one account from one address, the server answers `429` and says how long to wait. For one address and any accounts it is 100, and for one account from any addresses 50 in ten minutes. An address from which the account has signed in before isn't held to these two. Several servers on one Postgres database count together. Behind a proxy it needs `--trustedProxies` to tell addresses apart: see [Self-hosting](self-hosting.md).

## How many emails

For each of these, more is refused within ten minutes:

| From or to | Emails |
| --- | --- |
| One address on the internet | 20 |
| One account that wants another email address | 5 |
| One mailbox | 10 |

The server answers `429` and says how long to wait, whether or not there is such an account. Only for a full mailbox it answers as if it had sent the email. An account gets the same email at most once in two minutes. Requests with the token of an administrator don't count. If `--trustedProxies` doesn't name your proxy, all people together count as one address, with 200 emails.

## Deleted accounts

What your app stored about a person stays when the account is deleted. A function can ask with the `tokenIdentifier` that you stored:

```ts example
const stillThere = await ctx.auth.accountExists(room.owner);
```
