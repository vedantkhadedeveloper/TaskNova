import type { TriageSuggestion } from '@shared/ai-contract';
import type { Task, TaskPatch } from '@/features/tasks/types';

/** The changes a suggestion would make to a task; empty when it agrees with the task as is. */
export function suggestionPatch(task: Task, s: TriageSuggestion): TaskPatch {
  const patch: TaskPatch = {};
  if (s.priority && s.priority !== task.priority) patch.priority = s.priority;
  if (s.dueDate && s.dueDate !== task.dueDate) patch.dueDate = s.dueDate;
  if (s.projectId && s.projectId !== task.projectId) patch.projectId = s.projectId;
  return patch;
}
