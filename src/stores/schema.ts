/** Validation for backups and imported data. */
import { z } from 'zod';
import { ISO_DATE_PATTERN, PRIORITIES, RECURRENCES, STATUSES, TIME_PATTERN } from '@shared/domain';
import { PROJECT_COLORS } from '@/features/tasks/types';

const SubtaskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  completed: z.boolean(),
});

export const TaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  notes: z.string().default(''),
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
  dueDate: z.string().regex(ISO_DATE_PATTERN).nullable(),
  dueTime: z.string().regex(TIME_PATTERN).nullable(),
  tags: z.array(z.string()),
  projectId: z.string().nullable(),
  subtasks: z.array(SubtaskSchema),
  estimateMinutes: z.number().int().nonnegative().nullable().default(null),
  recurrence: z.enum(RECURRENCES).nullable().default(null),
  order: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable(),
});

const ProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.enum(PROJECT_COLORS),
  createdAt: z.string(),
});

const FocusSessionSchema = z.object({
  id: z.string().min(1),
  completedAt: z.string(),
  minutes: z.number().positive(),
  taskId: z.string().nullable(),
});

const SettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']),
  focusMinutes: z.number().int().min(1).max(180),
  shortBreakMinutes: z.number().int().min(1).max(60),
  longBreakMinutes: z.number().int().min(1).max(120),
  dailyGoal: z.number().int().min(1).max(100),
  aiQuickAdd: z.boolean(),
});

export const PersistedDataSchema = z.object({
  version: z.number().int().positive(),
  exportedAt: z.string().optional(),
  tasks: z.array(TaskSchema),
  projects: z.array(ProjectSchema).default([]),
  focusSessions: z.array(FocusSessionSchema).default([]),
  settings: SettingsSchema.partial().default({}),
});

export type PersistedData = z.input<typeof PersistedDataSchema>;
