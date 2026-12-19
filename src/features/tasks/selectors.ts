/** Pure, framework-free queries over tasks. Easy to test, cheap to memoize. */
import { addDays } from 'date-fns';
import { fromIsoDate, instantToIsoDate, lastNDays, toIsoDate } from '@/lib/dates';
import { PRIORITY_RANK, type Task } from './types';

export const isDone = (task: Task) => task.status === 'done';
export const isActive = (task: Task) => task.status !== 'done';

export function isOverdue(task: Task, today: string): boolean {
  return isActive(task) && task.dueDate !== null && task.dueDate < today;
}

/** Due date (undated last), then time, then priority, then manual order. */
export function compareTasks(a: Task, b: Task): number {
  if (a.dueDate !== b.dueDate) {
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  if (a.dueTime !== b.dueTime) {
    if (a.dueTime === null) return 1;
    if (b.dueTime === null) return -1;
    return a.dueTime < b.dueTime ? -1 : 1;
  }
  const byPriority = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
  if (byPriority !== 0) return byPriority;
  if (a.order !== b.order) return a.order - b.order;
  return a.createdAt < b.createdAt ? -1 : 1;
}

export const sortTasks = (tasks: readonly Task[]) => [...tasks].sort(compareTasks);

export function selectToday(tasks: readonly Task[], today: string) {
  const open = tasks.filter((t) => isActive(t) && t.dueDate !== null && t.dueDate <= today);
  return {
    overdue: sortTasks(open.filter((t) => t.dueDate! < today)),
    today: sortTasks(open.filter((t) => t.dueDate === today)),
  };
}

export interface DayGroup {
  date: string;
  tasks: Task[];
}

/** Open tasks due after today: one group per day for `days` days, then everything later. */
export function selectUpcoming(tasks: readonly Task[], today: string, days = 7) {
  const start = fromIsoDate(today);
  const horizon = toIsoDate(addDays(start, days));
  const future = sortTasks(
    tasks.filter((t) => isActive(t) && t.dueDate !== null && t.dueDate > today),
  );
  const groups: DayGroup[] = Array.from({ length: days }, (_, i) => ({
    date: toIsoDate(addDays(start, i + 1)),
    tasks: [],
  }));
  const later: Task[] = [];
  for (const task of future) {
    if (task.dueDate! > horizon) later.push(task);
    else groups.find((g) => g.date === task.dueDate)?.tasks.push(task);
  }
  return { groups, later };
}

export function selectInbox(tasks: readonly Task[]) {
  return sortTasks(tasks.filter((t) => isActive(t) && t.projectId === null));
}

export function selectByProject(tasks: readonly Task[], projectId: string) {
  return sortTasks(tasks.filter((t) => isActive(t) && t.projectId === projectId));
}

export function selectCompleted(tasks: readonly Task[]) {
  return tasks
    .filter(isDone)
    .sort((a, b) => ((a.completedAt ?? '') < (b.completedAt ?? '') ? 1 : -1));
}

export function selectByTag(tasks: readonly Task[], tag: string) {
  return sortTasks(tasks.filter((t) => isActive(t) && t.tags.includes(tag)));
}

export function allTags(tasks: readonly Task[]): string[] {
  const counts = new Map<string, number>();
  for (const t of tasks)
    if (isActive(t)) for (const tag of t.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}

/** Case-insensitive search over title, notes, tags and subtasks. Every word must match. */
export function searchTasks(tasks: readonly Task[], query: string): Task[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return tasks.filter((t) => {
    const haystack = [
      t.title,
      t.notes,
      ...t.tags.map((x) => `#${x}`),
      ...t.subtasks.map((s) => s.title),
    ]
      .join(' ')
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** Tasks for one board column, in manual order. */
export function selectColumn(tasks: readonly Task[], status: Task['status']) {
  return tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);
}

// ---- Insights ---------------------------------------------------------------

export function completionsByDay(tasks: readonly Task[]): Map<string, number> {
  const byDay = new Map<string, number>();
  for (const t of tasks) {
    if (!t.completedAt) continue;
    const day = instantToIsoDate(t.completedAt);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  return byDay;
}

export function completedPerDay(tasks: readonly Task[], days: number, now = new Date()) {
  const byDay = completionsByDay(tasks);
  return lastNDays(days, now).map((date) => ({ date, count: byDay.get(date) ?? 0 }));
}

/**
 * Consecutive days with at least one completion, ending today. A streak stays
 * alive until the end of today even if nothing has been completed yet today.
 */
export function currentStreak(tasks: readonly Task[], now = new Date()): number {
  const byDay = completionsByDay(tasks);
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!byDay.has(toIsoDate(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (byDay.has(toIsoDate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function longestStreak(tasks: readonly Task[]): number {
  const days = [...completionsByDay(tasks).keys()].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of days) {
    run = prev && toIsoDate(addDays(fromIsoDate(prev), 1)) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}
