/** The app of the first page, as in the first steps of the documentation. */
export const samples = [
  { name: 'schema.ts', lang: 'ts', says: 'Describe the data', code: `import { defineSchema, defineTable } from 'pbvex/server';
import { v } from 'pbvex/values';

export default defineSchema({
  tasks: defineTable({
    title: v.string(),
    done: v.boolean(),
  }).index('by_done', ['done']),
});` },
  { name: 'tasks.ts', lang: 'ts', says: 'Write the functions', code: `import { mutation, query } from './_generated/server';
import { v } from 'pbvex/values';

export const list = query({
  args: {},
  returns: v.array(v.object({
    _id: v.id('tasks'), _creationTime: v.number(),
    title: v.string(), done: v.boolean(),
  })),
  handler: async (ctx) => ctx.db.query('tasks').take(100),
});

export const set = mutation({
  args: { id: v.id('tasks'), done: v.boolean() },
  handler: async (ctx, { id, done }) => {
    await ctx.db.patch(id, { done });
  },
});` },
  { name: 'Tasks.tsx', lang: 'tsx', says: 'Use them in your framework', code: `import { useMutation, useQuery } from '@pbvex/react';
import { api } from '#pbvex/_generated/api';

export function Tasks() {
  // Has the new result whenever a task changes.
  const tasks = useQuery(api.tasks.list, {});
  const set = useMutation(api.tasks.set);

  return tasks?.map((t) => (
    <button key={t._id}
      onClick={() => set({ id: t._id, done: !t.done })}>
      {t.done ? '✓' : '○'} {t.title}
    </button>
  ));
}` },
];
