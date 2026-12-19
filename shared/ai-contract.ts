/**
 * The contract between the browser and `/api/ai`.
 *
 * Both sides validate against these schemas: the server validates requests and
 * the model's output, the client validates responses. A change here is a change
 * to the API, so both ends stay in lockstep at compile time.
 */
import { z } from 'zod';
import { ISO_DATE_PATTERN, PRIORITIES, RECURRENCES, STATUSES, TIME_PATTERN } from './domain.js';

const isoDate = z.string().regex(ISO_DATE_PATTERN, 'Expected yyyy-MM-dd');
const time = z.string().regex(TIME_PATTERN, 'Expected HH:mm');
const shortText = (max: number) => z.string().trim().min(1).max(max);

/** Minimal view of a task sent to the model as context. */
export const TaskContextSchema = z.object({
  id: z.string().max(64),
  title: z.string().max(300),
  priority: z.enum(PRIORITIES),
  status: z.enum(STATUSES),
  dueDate: isoDate.nullable(),
  tags: z.array(z.string().max(40)).max(20),
  estimateMinutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60)
    .nullable(),
});
export type TaskContext = z.infer<typeof TaskContextSchema>;

const ClockSchema = z.object({
  /** The user's local date, so "tomorrow" means their tomorrow. */
  today: isoDate,
  /** IANA time zone, for wording only. */
  timeZone: z.string().max(64).optional(),
});

export const AiRequestSchema = z.discriminatedUnion('action', [
  ClockSchema.extend({
    action: z.literal('parse'),
    text: shortText(2000),
  }),
  z.object({
    action: z.literal('breakdown'),
    title: shortText(300),
    notes: z.string().max(4000).optional(),
  }),
  ClockSchema.extend({
    action: z.literal('plan'),
    tasks: z.array(TaskContextSchema).max(100),
    availableMinutes: z
      .number()
      .int()
      .min(15)
      .max(16 * 60)
      .optional(),
  }),
  ClockSchema.extend({
    action: z.literal('triage'),
    tasks: z.array(TaskContextSchema).min(1).max(50),
    projects: z.array(z.object({ id: z.string().max(64), name: z.string().max(100) })).max(50),
  }),
  ClockSchema.extend({
    action: z.literal('chat'),
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1).max(4000),
        }),
      )
      .min(1)
      .max(30),
    tasks: z.array(TaskContextSchema).max(100),
  }),
]);
export type AiRequest = z.infer<typeof AiRequestSchema>;
export type AiAction = AiRequest['action'];

export const TaskDraftSchema = z.object({
  title: shortText(300),
  notes: z.string().max(2000).default(''),
  priority: z.enum(PRIORITIES).default('none'),
  dueDate: isoDate.nullable().default(null),
  dueTime: time.nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  subtasks: z.array(shortText(200)).max(12).default([]),
  estimateMinutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60)
    .nullable()
    .default(null),
  recurrence: z.enum(RECURRENCES).nullable().default(null),
});
export type TaskDraft = z.infer<typeof TaskDraftSchema>;

export const ParseResultSchema = z.object({
  tasks: z.array(TaskDraftSchema).min(1).max(20),
});

export const BreakdownResultSchema = z.object({
  subtasks: z.array(shortText(200)).min(1).max(12),
  estimateMinutes: z
    .number()
    .int()
    .min(0)
    .max(24 * 60)
    .nullable()
    .default(null),
});

export const PlanResultSchema = z.object({
  summary: z.string().max(1200),
  /** Ids of the tasks to tackle today, in the recommended order. */
  orderedTaskIds: z.array(z.string()).max(100),
  tips: z.array(z.string().max(300)).max(5).default([]),
});

export const TriageSuggestionSchema = z.object({
  /** Id of a task from the request. */
  id: z.string(),
  priority: z.enum(PRIORITIES).nullable().default(null),
  dueDate: isoDate.nullable().default(null),
  /** Id of a project from the request, or null to leave it in the inbox. */
  projectId: z.string().nullable().default(null),
  reason: z.string().max(200).default(''),
});
export type TriageSuggestion = z.infer<typeof TriageSuggestionSchema>;

export const TriageResultSchema = z.object({
  suggestions: z.array(TriageSuggestionSchema).max(50),
});

export const ChatResultSchema = z.object({
  reply: z.string().min(1).max(8000),
});

export const AiResultSchemas = {
  parse: ParseResultSchema,
  breakdown: BreakdownResultSchema,
  plan: PlanResultSchema,
  triage: TriageResultSchema,
  chat: ChatResultSchema,
} as const satisfies Record<AiAction, z.ZodType>;

export type AiResult<A extends AiAction> = z.infer<(typeof AiResultSchemas)[A]>;

export const AI_ERROR_CODES = [
  'bad_request',
  'not_configured',
  'rate_limited',
  'upstream',
  'internal',
  'method_not_allowed',
] as const;
export type AiErrorCode = (typeof AI_ERROR_CODES)[number];

export const AiErrorBodySchema = z.object({
  error: z.object({
    code: z.enum(AI_ERROR_CODES),
    message: z.string(),
  }),
});
export type AiErrorBody = z.infer<typeof AiErrorBodySchema>;

export const AiStatusSchema = z.object({
  enabled: z.boolean(),
  model: z.string().nullable(),
});
export type AiStatus = z.infer<typeof AiStatusSchema>;
