import { toIsoDate } from '@/lib/dates';
import { isActive } from '@/features/tasks/selectors';
import type { Task } from '@/features/tasks/types';

/** Reminders older than this are skipped, so opening the app does not replay a backlog. */
export const REMINDER_WINDOW_MS = 15 * 60_000;

/** Stable key per occurrence: rescheduling a task gives it a fresh reminder. */
export const reminderKey = (task: Task) => `${task.id}@${task.dueDate}T${task.dueTime}`;

/** Open tasks whose due time has just arrived and that have not been announced yet. */
export function dueReminders(
  tasks: readonly Task[],
  now: Date,
  announced: ReadonlySet<string>,
): Task[] {
  const today = toIsoDate(now);
  return tasks.filter((task) => {
    if (!isActive(task) || task.dueDate !== today || !task.dueTime) return false;
    const [h = 0, m = 0] = task.dueTime.split(':').map(Number);
    const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime();
    const late = now.getTime() - due;
    return late >= 0 && late < REMINDER_WINDOW_MS && !announced.has(reminderKey(task));
  });
}
