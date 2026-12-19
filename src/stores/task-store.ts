/**
 * The app's persistent data: tasks, projects, focus sessions and settings.
 *
 * Local-first: everything lives in localStorage, versioned so the schema can
 * evolve with migrations. Status is the single source of truth for completion;
 * `completedAt` is kept in sync by every action that changes status.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { todayIso } from '@/lib/dates';
import { nextOccurrence } from '@/features/tasks/recurrence';
import type {
  NewTask,
  Project,
  ProjectColor,
  Status,
  Subtask,
  Task,
  TaskPatch,
} from '@/features/tasks/types';
import { seedTasks } from './seed';
import { PersistedDataSchema, type PersistedData } from './schema';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  theme: ThemePreference;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  /** Tasks the user aims to complete per day. */
  dailyGoal: number;
  /** Use the AI parser for quick add when available. */
  aiQuickAdd: boolean;
}

export interface FocusSession {
  id: string;
  completedAt: string;
  minutes: number;
  taskId: string | null;
}

interface Data {
  tasks: Task[];
  projects: Project[];
  focusSessions: FocusSession[];
  settings: Settings;
}

interface Actions {
  addTask: (input: NewTask) => Task;
  addTasks: (inputs: NewTask[]) => Task[];
  updateTask: (id: string, patch: TaskPatch) => void;
  setStatus: (id: string, status: Status) => void;
  toggleTask: (id: string) => void;
  /**
   * Toggles completion. Completing a recurring task also creates its next
   * occurrence, which is returned so the caller can mention or undo it.
   */
  completeTask: (id: string) => Task | undefined;
  /** Removes a task and returns it so the caller can offer undo. */
  deleteTask: (id: string) => Task | undefined;
  restoreTask: (task: Task) => void;
  /** Moves a task to `status` at `index` within that column (board drag and drop). */
  moveTask: (id: string, status: Status, index: number) => void;
  clearCompleted: () => Task[];

  addSubtask: (taskId: string, title: string) => void;
  addSubtasks: (taskId: string, titles: string[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  renameSubtask: (taskId: string, subtaskId: string, title: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;

  addProject: (name: string, color: ProjectColor) => Project;
  updateProject: (id: string, patch: Partial<Pick<Project, 'name' | 'color'>>) => void;
  deleteProject: (id: string) => void;

  logFocusSession: (minutes: number, taskId: string | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  exportData: () => PersistedData;
  importData: (raw: unknown) => { ok: true } | { ok: false; error: string };
  resetAll: () => void;
}

export type TaskStore = Data & Actions;

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  dailyGoal: 5,
  aiQuickAdd: true,
};

export const STORAGE_KEY = 'tasknova';
export const STORAGE_VERSION = 2;

const nowIso = () => new Date().toISOString();

const emptyData = (): Data => ({
  tasks: [],
  projects: [],
  focusSessions: [],
  settings: { ...DEFAULT_SETTINGS },
});

function buildTask(input: NewTask, order: number): Task {
  const now = nowIso();
  const status = input.status ?? 'todo';
  return {
    id: createId(),
    title: input.title.trim(),
    notes: input.notes?.trim() ?? '',
    status,
    priority: input.priority ?? 'none',
    dueDate: input.dueDate ?? null,
    dueTime: input.dueDate ? (input.dueTime ?? null) : null,
    tags: [...new Set((input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))],
    projectId: input.projectId ?? null,
    subtasks: (input.subtasks ?? [])
      .map((title) => title.trim())
      .filter(Boolean)
      .map((title) => ({ id: createId(), title, completed: false })),
    estimateMinutes: input.estimateMinutes ?? null,
    recurrence: input.recurrence ?? null,
    order,
    createdAt: now,
    updatedAt: now,
    completedAt: status === 'done' ? now : null,
  };
}

const nextOrder = (tasks: readonly Task[]) =>
  tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;

/** Applies a status change, keeping `completedAt` consistent. */
function withStatus(task: Task, status: Status): Task {
  if (task.status === status) return task;
  return {
    ...task,
    status,
    completedAt: status === 'done' ? nowIso() : null,
    updatedAt: nowIso(),
  };
}

export const useTaskStore = create<TaskStore>()(
  persist(
    (set, get) => {
      const mapTask = (id: string, fn: (task: Task) => Task) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) }));
      const mapSubtasks = (taskId: string, fn: (subtasks: Subtask[]) => Subtask[]) =>
        mapTask(taskId, (t) => ({ ...t, subtasks: fn(t.subtasks), updatedAt: nowIso() }));

      return {
        ...emptyData(),
        tasks: seedTasks(),

        addTask: (input) => get().addTasks([input])[0]!,

        addTasks: (inputs) => {
          const base = nextOrder(get().tasks);
          const created = inputs
            .filter((input) => input.title.trim())
            .map((input, i) => buildTask(input, base + i));
          set((s) => ({ tasks: [...s.tasks, ...created] }));
          return created;
        },

        updateTask: (id, patch) =>
          mapTask(id, (t) => {
            const { status, ...rest } = patch;
            const next = { ...t, ...rest, updatedAt: nowIso() };
            if (rest.dueDate === null) next.dueTime = null;
            return status ? withStatus(next, status) : next;
          }),

        setStatus: (id, status) => mapTask(id, (t) => withStatus(t, status)),

        toggleTask: (id) =>
          mapTask(id, (t) => withStatus(t, t.status === 'done' ? 'todo' : 'done')),

        completeTask: (id) => {
          const task = get().tasks.find((t) => t.id === id);
          if (!task) return undefined;
          if (task.status === 'done' || !task.recurrence) {
            get().toggleTask(id);
            return undefined;
          }
          get().setStatus(id, 'done');
          const [next] = get().addTasks([
            {
              title: task.title,
              notes: task.notes,
              priority: task.priority,
              dueDate: nextOccurrence(task.dueDate, task.recurrence, todayIso()),
              dueTime: task.dueTime,
              tags: task.tags,
              projectId: task.projectId,
              estimateMinutes: task.estimateMinutes,
              recurrence: task.recurrence,
              subtasks: task.subtasks.map((s) => s.title),
            },
          ]);
          // The finished occurrence keeps its history but no longer repeats.
          mapTask(id, (t) => ({ ...t, recurrence: null }));
          return next;
        },

        deleteTask: (id) => {
          const task = get().tasks.find((t) => t.id === id);
          if (task) set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
          return task;
        },

        restoreTask: (task) =>
          set((s) => (s.tasks.some((t) => t.id === task.id) ? s : { tasks: [...s.tasks, task] })),

        moveTask: (id, status, index) =>
          set((s) => {
            const moving = s.tasks.find((t) => t.id === id);
            if (!moving) return s;
            const column = s.tasks
              .filter((t) => t.status === status && t.id !== id)
              .sort((a, b) => a.order - b.order);
            const moved = withStatus(moving, status);
            column.splice(Math.max(0, Math.min(index, column.length)), 0, moved);
            const orders = new Map(column.map((t, i) => [t.id, i]));
            return {
              tasks: s.tasks.map((t) => {
                const base = t.id === id ? moved : t;
                const order = orders.get(t.id);
                return order === undefined || order === base.order ? base : { ...base, order };
              }),
            };
          }),

        clearCompleted: () => {
          const removed = get().tasks.filter((t) => t.status === 'done');
          set((s) => ({ tasks: s.tasks.filter((t) => t.status !== 'done') }));
          return removed;
        },

        addSubtask: (taskId, title) => get().addSubtasks(taskId, [title]),

        addSubtasks: (taskId, titles) => {
          const fresh = titles
            .map((t) => t.trim())
            .filter(Boolean)
            .map((title) => ({ id: createId(), title, completed: false }));
          if (fresh.length) mapSubtasks(taskId, (subs) => [...subs, ...fresh]);
        },

        toggleSubtask: (taskId, subtaskId) =>
          mapSubtasks(taskId, (subs) =>
            subs.map((s) => (s.id === subtaskId ? { ...s, completed: !s.completed } : s)),
          ),

        renameSubtask: (taskId, subtaskId, title) => {
          const trimmed = title.trim();
          if (!trimmed) return get().deleteSubtask(taskId, subtaskId);
          mapSubtasks(taskId, (subs) =>
            subs.map((s) => (s.id === subtaskId ? { ...s, title: trimmed } : s)),
          );
        },

        deleteSubtask: (taskId, subtaskId) =>
          mapSubtasks(taskId, (subs) => subs.filter((s) => s.id !== subtaskId)),

        addProject: (name, color) => {
          const project: Project = {
            id: createId(),
            name: name.trim(),
            color,
            createdAt: nowIso(),
          };
          set((s) => ({ projects: [...s.projects, project] }));
          return project;
        },

        updateProject: (id, patch) =>
          set((s) => ({
            projects: s.projects.map((p) =>
              p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim() || p.name } : p,
            ),
          })),

        deleteProject: (id) =>
          set((s) => ({
            projects: s.projects.filter((p) => p.id !== id),
            tasks: s.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
          })),

        logFocusSession: (minutes, taskId) =>
          set((s) => ({
            focusSessions: [
              ...s.focusSessions,
              { id: createId(), completedAt: nowIso(), minutes, taskId },
            ].slice(-2000),
          })),

        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

        exportData: () => {
          const { tasks, projects, focusSessions, settings } = get();
          return {
            version: STORAGE_VERSION,
            exportedAt: nowIso(),
            tasks,
            projects,
            focusSessions,
            settings,
          };
        },

        importData: (raw) => {
          const parsed = PersistedDataSchema.safeParse(raw);
          if (!parsed.success) {
            return { ok: false, error: 'This file is not a valid TaskNova backup.' };
          }
          const { tasks, projects, focusSessions, settings } = parsed.data;
          set({ tasks, projects, focusSessions, settings: { ...DEFAULT_SETTINGS, ...settings } });
          return { ok: true };
        },

        resetAll: () => set(emptyData()),
      };
    },
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ tasks, projects, focusSessions, settings }): Data => ({
        tasks,
        projects,
        focusSessions,
        settings,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<Data>;
        return {
          ...current,
          ...stored,
          settings: { ...DEFAULT_SETTINGS, ...stored.settings },
        };
      },
      // Schema upgrades, keyed by the version they upgrade from.
      migrate: (persisted, version) => migrate(persisted, version),
    },
  ),
);

/** Upgrades persisted data from older storage versions. Exported for tests. */
export function migrate(persisted: unknown, version: number): Data {
  const data = (persisted ?? {}) as Partial<Data> & Record<string, unknown>;
  if (version < 2) {
    // v2 added recurring tasks.
    data.tasks = (data.tasks ?? []).map((t) => ({ ...t, recurrence: t.recurrence ?? null }));
  }
  return data as Data;
}

/** Keeps several open tabs in sync. Returns an unsubscribe function. */
export function syncAcrossTabs(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) void useTaskStore.persist.rehydrate();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
