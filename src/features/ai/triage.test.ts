import { describe, expect, it } from 'vitest';
import type { Task } from '@/features/tasks/types';
import { suggestionPatch } from './triage';

const task = { priority: 'none', dueDate: '2026-12-20', projectId: null } as Task;

describe('suggestionPatch', () => {
  it('includes only fields that would change', () => {
    expect(
      suggestionPatch(task, {
        id: 'a',
        priority: 'high',
        dueDate: '2026-12-20',
        projectId: 'p',
        reason: '',
      }),
    ).toEqual({ priority: 'high', projectId: 'p' });
  });

  it('is empty when the suggestion agrees with the task', () => {
    expect(
      suggestionPatch(task, {
        id: 'a',
        priority: null,
        dueDate: null,
        projectId: null,
        reason: '',
      }),
    ).toEqual({});
  });
});
