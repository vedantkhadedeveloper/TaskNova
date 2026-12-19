import type { Priority, Recurrence, Status } from '@shared/domain';

export type { Priority, Recurrence, Status };
export { PRIORITIES, RECURRENCES, STATUSES } from '@shared/domain';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  status: Status;
  priority: Priority;
  /** Local calendar date, `yyyy-MM-dd`. */
  dueDate: string | null;
  /** Local wall-clock time, `HH:mm`. Only meaningful with a due date. */
  dueTime: string | null;
  tags: string[];
  projectId: string | null;
  subtasks: Subtask[];
  estimateMinutes: number | null;
  /** Repeat rule. Completing a recurring task schedules the next occurrence. */
  recurrence: Recurrence | null;
  /** Manual sort position within a list or board column. Lower comes first. */
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  color: ProjectColor;
  createdAt: string;
}

export const PROJECT_COLORS = [
  'indigo',
  'sky',
  'emerald',
  'amber',
  'rose',
  'violet',
  'slate',
] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

/** Fields a caller may set when creating a task; everything else has defaults. */
export type NewTask = Pick<Task, 'title'> &
  Partial<
    Pick<
      Task,
      | 'notes'
      | 'priority'
      | 'dueDate'
      | 'dueTime'
      | 'tags'
      | 'projectId'
      | 'estimateMinutes'
      | 'recurrence'
      | 'status'
    >
  > & { subtasks?: string[] };

export type TaskPatch = Partial<Omit<Task, 'id' | 'createdAt' | 'updatedAt'>>;

export const PRIORITY_LABEL: Record<Priority, string> = {
  none: 'No priority',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const STATUS_LABEL: Record<Status, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
};

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  daily: 'Every day',
  weekdays: 'Every weekday',
  weekly: 'Every week',
  monthly: 'Every month',
  yearly: 'Every year',
};

/** Higher ranks sort first. */
export const PRIORITY_RANK: Record<Priority, number> = { high: 3, medium: 2, low: 1, none: 0 };
