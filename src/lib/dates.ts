/**
 * Date helpers. Due dates are stored as local calendar dates (`yyyy-MM-dd`)
 * rather than instants, so a task due "Friday" stays on Friday when the user
 * travels across time zones.
 */
import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parse,
  parseISO,
  startOfDay,
} from 'date-fns';

export const DATE_FORMAT = 'yyyy-MM-dd';

export function toIsoDate(date: Date): string {
  return format(date, DATE_FORMAT);
}

/** Parses a stored `yyyy-MM-dd` value as local midnight. */
export function fromIsoDate(value: string): Date {
  return parse(value, DATE_FORMAT, new Date());
}

export function isIsoDate(value: unknown): value is string {
  return (
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(fromIsoDate(value))
  );
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

/** Whole calendar days from `now` to `isoDate` (negative when in the past). */
export function daysFromToday(isoDate: string, now: Date = new Date()): number {
  return differenceInCalendarDays(fromIsoDate(isoDate), startOfDay(now));
}

/** Human label for a due date: Today, Tomorrow, Yesterday, weekday, or a short date. */
export function formatDueDate(isoDate: string, now: Date = new Date()): string {
  const diff = daysFromToday(isoDate, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const date = fromIsoDate(isoDate);
  if (diff > 1 && diff < 7) return format(date, 'EEEE');
  if (date.getFullYear() === now.getFullYear()) return format(date, 'EEE, MMM d');
  return format(date, 'MMM d, yyyy');
}

export function formatTime(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const date = new Date(2000, 0, 1, h, m);
  return format(date, m === 0 ? 'h a' : 'h:mm a');
}

/** Local calendar date of an ISO instant (e.g. a `completedAt` timestamp). */
export function instantToIsoDate(instant: string): string {
  return toIsoDate(parseISO(instant));
}

export function lastNDays(n: number, now: Date = new Date()): string[] {
  const start = startOfDay(now);
  return Array.from({ length: n }, (_, i) => toIsoDate(addDays(start, i - (n - 1))));
}

export function userTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}
