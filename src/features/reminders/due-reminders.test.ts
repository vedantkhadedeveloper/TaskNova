import { describe, expect, it } from 'vitest';
import type { Task } from '@/features/tasks/types';
import { dueReminders, reminderKey } from './due-reminders';

const NOW = new Date(2026, 11, 16, 14, 5);
const task = (fields: Partial<Task>): Task => ({
  id: 'a',
  title: 'A',
  notes: '',
  status: 'todo',
  priority: 'none',
  dueDate: '2026-12-16',
  dueTime: '14:00',
  tags: [],
  projectId: null,
  subtasks: [],
  estimateMinutes: null,
  recurrence: null,
  order: 0,
  createdAt: '',
  updatedAt: '',
  completedAt: null,
  ...fields,
});

describe('dueReminders', () => {
  it('fires for open tasks whose time has just arrived', () => {
    expect(dueReminders([task({})], NOW, new Set())).toHaveLength(1);
  });

  it('skips future, stale, undated, done and already announced tasks', () => {
    const tasks = [
      task({ id: 'future', dueTime: '14:30' }),
      task({ id: 'stale', dueTime: '13:00' }),
      task({ id: 'notime', dueTime: null }),
      task({ id: 'tomorrow', dueDate: '2026-12-17' }),
      task({ id: 'done', status: 'done' }),
    ];
    expect(dueReminders(tasks, NOW, new Set())).toEqual([]);
    const t = task({});
    expect(dueReminders([t], NOW, new Set([reminderKey(t)]))).toEqual([]);
  });

  it('gives a rescheduled task a new reminder', () => {
    const before = task({ dueTime: '13:00' });
    const after = task({ dueTime: '14:00' });
    expect(dueReminders([after], NOW, new Set([reminderKey(before)]))).toHaveLength(1);
  });
});
