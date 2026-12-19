/** Welcome tasks shown on first launch; they double as a feature tour. */
import { addDays } from 'date-fns';
import { createId } from '@/lib/id';
import { toIsoDate } from '@/lib/dates';
import type { Task } from '@/features/tasks/types';

export function seedTasks(now = new Date()): Task[] {
  const at = now.toISOString();
  const today = toIsoDate(now);
  const make = (order: number, fields: Partial<Task> & Pick<Task, 'title'>): Task => ({
    id: createId(),
    notes: '',
    status: 'todo',
    priority: 'none',
    dueDate: null,
    dueTime: null,
    tags: [],
    projectId: null,
    subtasks: [],
    estimateMinutes: null,
    recurrence: null,
    order,
    createdAt: at,
    updatedAt: at,
    completedAt: null,
    ...fields,
  });
  const sub = (title: string) => ({ id: createId(), title, completed: false });

  return [
    make(0, {
      title: 'Welcome to TaskNova 👋 — tick me off',
      notes: 'Click the circle to complete a task. Click the title to open its details.',
      dueDate: today,
      priority: 'high',
      tags: ['getting-started'],
    }),
    make(1, {
      title: 'Try quick add: "Call Sam tomorrow 4pm #personal !high"',
      notes:
        'Press N anywhere to add a task. Dates, times, #tags, !priority and ~30m estimates are understood as you type.',
      dueDate: today,
      tags: ['getting-started'],
    }),
    make(2, {
      title: 'Press ⌘K / Ctrl K to open the command palette',
      dueDate: today,
      tags: ['getting-started'],
      subtasks: [sub('Search for a task'), sub('Jump to the Board'), sub('Switch the theme')],
    }),
    make(3, {
      title: 'Ask Nova to break a big task into steps',
      notes: 'Open a task and press "Break down with AI". Requires GEMINI_API_KEY on the server.',
      dueDate: toIsoDate(addDays(now, 1)),
      tags: ['getting-started', 'ai'],
    }),
    make(4, {
      title: 'Plan your day with AI from the Today view',
      dueDate: toIsoDate(addDays(now, 2)),
      tags: ['getting-started', 'ai'],
    }),
  ];
}
