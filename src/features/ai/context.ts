import type { TaskContext } from '@shared/ai-contract';
import { compareTasks, isActive } from '@/features/tasks/selectors';
import type { Task } from '@/features/tasks/types';

const MAX_CONTEXT_TASKS = 100;

/** Minimal view of a task for the model: no notes, ids kept short. */
export function toTaskContext(task: Task): TaskContext {
  return {
    id: task.id,
    title: task.title.slice(0, 300),
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate,
    tags: task.tags.slice(0, 20).map((t) => t.slice(0, 40)),
    estimateMinutes: task.estimateMinutes,
  };
}

/**
 * The open tasks most worth showing the model, most relevant first:
 * dated tasks by due date, then by priority. Capped to keep requests small.
 */
export function openTaskContext(tasks: readonly Task[]): TaskContext[] {
  return tasks
    .filter(isActive)
    .sort(compareTasks)
    .slice(0, MAX_CONTEXT_TASKS)
    .map(toTaskContext);
}
