/** Domain constants shared by the client and the AI server. */

export const PRIORITIES = ['none', 'low', 'medium', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const STATUSES = ['todo', 'in_progress', 'done'] as const;
export type Status = (typeof STATUSES)[number];

export const RECURRENCES = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const;
export type Recurrence = (typeof RECURRENCES)[number];

/** Calendar date in `yyyy-MM-dd` form, interpreted in the user's local time zone. */
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** 24-hour wall-clock time in `HH:mm` form. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
