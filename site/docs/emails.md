# Emails

Send emails of your own from an action.

The texts are in `pbvex/emails/`, one file for each. This one is called `welcome`:

```json pbvex/emails/welcome.json
{
  "subject": "Welcome, {{name}}",
  "text": "Hello {{name}},\n\nyour first channel is {{link}}",
  "html": "<p>Hello {{name}},</p><p>your first channel is <a href=\"{{link}}\">here</a>.</p>"
}
```

An email needs `subject` and `text`, `html` or both. Only actions can send. To send one because of a change in the database, schedule the action in the mutation. Then the email only goes out if the change was kept:

```ts pbvex/schema.ts#tables
  guests: defineTable({ name: v.string(), email: v.string() }),
```

```ts pbvex/welcome.ts
import { internalAction, mutation } from './_generated/server';
import { v } from 'pbvex/values';
import { internal } from './_generated/api';

export const send = internalAction({
  args: { to: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    await ctx.email.send({
      template: 'welcome',
      to: args.to,
      variables: { name: args.name, link: 'https://app.example.com/general' },
    });
  },
});

export const join = mutation({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert('guests', args);
    await ctx.scheduler.runAfter(0, internal.welcome.send, { to: args.email, name: args.name });
  },
});
```

**In a real app, don't let everybody choose who gets an email.** Use the address of the [account](sign-in.md) that calls.

- `to`, `cc` and `bcc` take one address or a list, together at most 50.
- Every variable in the text has to be given. In `html` its value can't add markup, but check a link that comes from somebody else.
- Emails go through the same mail server as those [about accounts](sign-in.md#emails). Without one, `send` fails.
