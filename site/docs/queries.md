# Reading data

Find documents through indexes, a page at a time, and put related ones together.

The examples here use two more tables. Add them to `pbvex/schema.ts`:

```ts pbvex/schema.ts#tables
  tasks: defineTable({
    project: v.string(),
    done: v.boolean(),
    due: v.number(),
    title: v.string(),
  }).index('by_project', ['project', 'done', 'due']),
  comments: defineTable({
    task: v.id('tasks'),
    body: v.string(),
  }).index('by_task', ['task']),
```

A query names a table, then an index with a range, and ends with how much you want:

```ts pbvex/tasks.ts
import { ApplicationError } from 'pbvex/server';
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const add = mutation({
  args: { project: v.string(), title: v.string(), due: v.number() },
  returns: v.id('tasks'),
  handler: async (ctx, args) => ctx.db.insert('tasks', { ...args, done: false }),
});

export const finish = mutation({
  args: { id: v.id('tasks') },
  handler: async (ctx, args) => {
    if (!(await ctx.db.get(args.id))) throw new ApplicationError('not_found', {});
    await ctx.db.patch(args.id, { done: true });
  },
});

export const dueBefore = query({
  args: { project: v.string(), time: v.number() },
  handler: async (ctx, args) =>
    ctx.db
      .query('tasks')
      .withIndex('by_project', (q) =>
        q.eq('project', args.project).eq('done', false).lt('due', args.time))
      .take(100),
});
```

## Indexes

An index is a list of fields, and a range uses them from the left: any number of `eq`, then at most one field with `gt`, `gte`, `lt` or `lte`. `by_project` finds the tasks of a project, those of them that are open, and those of them that are due. It can't find what is due in all projects: that needs an index of its own.

Results come in the order of the index, and `.order('desc')` turns it around. Without an index they come in the order in which they were made. To sort by something else, make an index for it.

An index doesn't keep two documents from having the same value. If there must be only one, look for it in the mutation before you insert. Mutations can't come between each other, so that is safe.

`.filter()` checks what the range has found, so use it only for the rest:

```ts example
.filter((q) => q.neq(q.field('title'), ''))
```

## How much

| Ends with | Gives |
| --- | --- |
| `first()` | the first document, or `null` |
| `unique()` | the only one, or `null`. It fails if there are more |
| `take(n)` | at most `n` |
| `collect()` | all of them. It fails if there are more than 1,024 |
| `paginate(…)` | one page, and where the next one starts |

`ctx.db.get(id)` gives one document, or `null`. It is the fastest way if you have the id.

Changes are `insert`, `patch`, which sets some fields, `replace`, which sets all, and `delete`.

## Pages

For lists that grow, let the client pass on where it stopped:

```ts pbvex/lists.ts
import { paginationResultValidator } from 'pbvex/server';
import { query } from './_generated/server';
import { v } from 'pbvex/values';
import schema from './schema';

export const tasks = query({
  args: { project: v.string(), cursor: v.union(v.string(), v.null()) },
  returns: paginationResultValidator(schema.tables.tasks.documentValidator),
  handler: async (ctx, args) =>
    ctx.db
      .query('tasks')
      .withIndex('by_project', (q) => q.eq('project', args.project))
      .paginate({ cursor: args.cursor, numItems: 2 }),
});
```

```ts pages.ts
import { Client } from '@pbvex/client';
import { api } from '#pbvex/_generated/api';

const client = new Client('http://127.0.0.1:8090');
for (const title of ['Paint', 'Sand', 'Varnish']) {
  await client.mutation(api.tasks.add, { project: 'garden', title, due: Date.now() });
}

let cursor: string | null = null;
for (;;) {
  const page = await client.query(api.lists.tasks, { project: 'garden', cursor });
  console.log(page.page.map((task) => task.title));
  if (page.isDone) break;
  cursor = page.continueCursor;
}
```

```sh
node pages.ts
```

```text output
[ 'Paint', 'Sand' ]
[ 'Varnish' ]
```

A cursor only fits the query that it came from. When the project or the order changes, start again with `null`.

## Related documents

There are no joins. Store the id of the other document, with an index on it, and put the parts together in one query. Then the client asks once, and hears about changes in all of them.

```ts pbvex/comments.ts
import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const add = mutation({
  args: { task: v.id('tasks'), body: v.string() },
  returns: v.id('comments'),
  handler: async (ctx, args) => ctx.db.insert('comments', args),
});

export const taskWithComments = query({
  args: { id: v.id('tasks') },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) return null;
    const comments = await ctx.db
      .query('comments')
      .withIndex('by_task', (q) => q.eq('task', task._id))
      .take(50);
    return { ...task, comments };
  },
});
```

- For many to many, such as people in projects, make a table with both ids and an index for each direction.
- Deleting a task leaves its comments. Delete them in the same mutation, or some at a time with the [scheduler](scheduling.md).
- `v.id('tasks')` makes sure that an id is from that table, not that the document still exists. `get` may give `null`.
