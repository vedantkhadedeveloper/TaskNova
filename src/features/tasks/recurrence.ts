/** Pure date math for recurring tasks. */
import { addDays, addMonths, addWeeks, addYears, isWeekend } from 'date-fns';
import { fromIsoDate, toIsoDate } from '@/lib/dates';
import type { Recurrence } from './types';

function step(date: Date, rule: Recurrence): Date {
  switch (rule) {
    case 'daily':
      return addDays(date, 1);
    case 'weekdays': {
      let next = addDays(date, 1);
      while (isWeekend(next)) next = addDays(next, 1);
      return next;
    }
    case 'weekly':
      return addWeeks(date, 1);
    case 'monthly':
      return addMonths(date, 1);
    case 'yearly':
      return addYears(date, 1);
  }
}

/**
 * The next due date after completing an occurrence due on `dueDate`.
 * When the task was completed late, occurrences that are already in the past
 * are skipped, so finishing a week-old daily task schedules it for tomorrow
 * instead of yesterday. The result is always after `today`.
 */
export function nextOccurrence(dueDate: string | null, rule: Recurrence, today: string): string {
  let next = step(fromIsoDate(dueDate ?? today), rule);
  // Bounded loop: at most a few hundred steps even for daily tasks years overdue.
  for (let i = 0; i < 5000 && toIsoDate(next) <= today; i++) next = step(next, rule);
  return toIsoDate(next);
}
