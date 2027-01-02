# Scheduling

Run functions later, or on a calendar.

A mutation or an action can have another mutation or action run later. The queue is in the database, so it survives a restart. If a mutation fails, what it scheduled is gone too.

```ts pbvex/reminders.ts
import { mutation } from './_generated/server';
import { v } from 'pbvex/values';
import { MINUTE_MS, type JobId } from 'pbvex/server';
import { internal } from './_generated/api';

export const clearIn = mutation({
  args: { channel: v.string(), minutes: v.number() },
  returns: v.string(),
  handler: async (ctx, args) =>
    ctx.scheduler.runAfter(args.minutes * MINUTE_MS, internal.cleanup.clear, { channel: args.channel }),
});

export const clearAt = mutation({
  args: { channel: v.string(), time: v.number() },
  returns: v.string(),
  handler: async (ctx, args) =>
    ctx.scheduler.runAt(new Date(args.time), internal.cleanup.clear, { channel: args.channel }),
});

export const keep = mutation({
  args: { job: v.string() },
  handler: async (ctx, args) => {
    await ctx.scheduler.cancel(args.job as JobId);
  },
});
```

`internal.cleanup.clear` is from [Functions](functions.md#internal-functions). Both `runAfter` and `runAt` give the id of a job, which `cancel` takes. The Jobs page of the [dashboard](dashboard.md) shows what waits and what failed.

## On a calendar

Schedules are in `pbvex/crons.ts`. The five fields are minute, hour, day, month and weekday, in UTC.

```ts pbvex/crons.ts
import { cronJobs } from 'pbvex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

crons.cron('empty-the-test-channel', '0 3 * * *', internal.cleanup.clear, { channel: 'test' });

export default crons;
```

| Fields | When |
| --- | --- |
| `*/15 * * * *` | every quarter of an hour |
| `0 9 * * 1-5` | at nine from Monday to Friday |
| `0 0 1 * *` | on the first of the month |
| `@hourly`, `@daily`, `@weekly`, `@monthly`, `@yearly` | at the start of each |

If both a day and a weekday are given, both have to fit. What falls into a time when the server is off is left out.

`pbvex crons off --dir DIR` turns all schedules off, also while the server runs, and `pbvex crons on` turns them on again. The Jobs page of the [dashboard](dashboard.md) has a button for it. Functions that were scheduled with `runAfter` and `runAt` run anyway.

## What to expect

- **A job can run more than once.** One that fails, takes too long or is cut off by a restart is tried again, up to five times, with longer and longer waits. Write it so that a second time does no harm. An `ApplicationError` ends it at once.
- A job runs the code that was active when it was scheduled, also after a new upload.
- Nobody is signed in when it runs. Pass the id of the account if it matters, and check again what that account may do.
- Up to five jobs run at the same time. The time that you give is the earliest, not a promise.
- Finished jobs are listed for seven days.
