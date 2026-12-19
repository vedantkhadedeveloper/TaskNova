import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { formatDistanceToNow, parseISO } from 'date-fns';
import {
  CalendarDays,
  Clock,
  Copy,
  Flag,
  Folder,
  Hash,
  ListChecks,
  Plus,
  Repeat,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { useAiEnabled } from '@/hooks/useAiStatus';
import { AiError, callAi } from '@/lib/ai-client';
import { cn } from '@/lib/cn';
import { todayIso } from '@/lib/dates';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';
import { PRIORITY_STYLES } from '../styles';
import {
  PRIORITIES,
  PRIORITY_LABEL,
  RECURRENCES,
  RECURRENCE_LABEL,
  STATUSES,
  STATUS_LABEL,
  type Recurrence,
  type Task,
} from '../types';
import { useTaskActions } from '../useTaskActions';
import { TaskCheckbox } from './TaskCheckbox';
import { formatMinutes } from '@/lib/format';

const ESTIMATES = [5, 10, 15, 30, 45, 60, 90, 120, 180, 240, 480];

/** Side sheet for viewing and editing the selected task. */
export function TaskDetail() {
  const selectedId = useUiStore((s) => s.selectedTaskId);
  const selectTask = useUiStore((s) => s.selectTask);
  const task = useTaskStore((s) => s.tasks.find((t) => t.id === selectedId));

  return (
    <Dialog
      open={Boolean(task)}
      onClose={() => selectTask(null)}
      placement="right"
      title="Task details"
      hideHeader
    >
      {/* Keyed so local draft state resets when another task is opened. */}
      {task && <TaskEditor key={task.id} task={task} onClose={() => selectTask(null)} />}
    </Dialog>
  );
}

function TaskEditor({ task, onClose }: { task: Task; onClose: () => void }) {
  const store = useTaskStore.getState();
  const projects = useTaskStore((s) => s.projects);
  const { toggle, remove } = useTaskActions();
  const navigate = useNavigate();
  const done = task.status === 'done';
  const update = (patch: Parameters<typeof store.updateTask>[1]) =>
    store.updateTask(task.id, patch);

  const duplicate = () => {
    const copy = store.addTask({
      title: `${task.title} (copy)`,
      notes: task.notes,
      priority: task.priority,
      dueDate: task.dueDate,
      dueTime: task.dueTime,
      tags: task.tags,
      projectId: task.projectId,
      estimateMinutes: task.estimateMinutes,
      recurrence: task.recurrence,
      subtasks: task.subtasks.map((s) => s.title),
    });
    useUiStore.getState().selectTask(copy.id);
    toast('Task duplicated', { tone: 'success' });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-zinc-200/80 px-4 py-2.5 dark:border-zinc-800">
        <StatusPicker value={task.status} onChange={(status) => update({ status })} />
        <div className="ml-auto flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Focus on this task"
            title="Focus on this task"
            onClick={() => {
              onClose();
              void navigate(`/focus?task=${task.id}`);
            }}
          >
            <Timer />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Duplicate task"
            title="Duplicate"
            onClick={duplicate}
          >
            <Copy />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete task"
            title="Delete"
            onClick={() => remove(task.id)}
            className="hover:text-red-600 dark:hover:text-red-400"
          >
            <Trash2 />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="flex items-start gap-3">
          <div className="pt-2">
            <TaskCheckbox
              checked={done}
              priority={task.priority}
              onToggle={() => toggle(task.id)}
              label={done ? 'Mark as not done' : 'Complete task'}
            />
          </div>
          <TitleEditor value={task.title} done={done} onSave={(title) => update({ title })} />
        </div>

        <dl className="mt-5 grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-2.5 text-sm">
          <Prop icon={<CalendarDays />} label="Due date">
            <div className="flex gap-2">
              <Input
                type="date"
                aria-label="Due date"
                value={task.dueDate ?? ''}
                onChange={(e) => update({ dueDate: e.target.value || null })}
                className="h-8 flex-1"
              />
              {task.dueDate && (
                <Input
                  type="time"
                  aria-label="Due time"
                  value={task.dueTime ?? ''}
                  onChange={(e) => update({ dueTime: e.target.value || null })}
                  className="h-8 w-28"
                />
              )}
            </div>
          </Prop>
          <Prop icon={<Repeat />} label="Repeat">
            <Select
              aria-label="Repeat"
              value={task.recurrence ?? ''}
              onChange={(e) => {
                const recurrence = (e.target.value || null) as Recurrence | null;
                // A repeating task needs a start date; default to today.
                update(
                  recurrence && !task.dueDate
                    ? { recurrence, dueDate: todayIso() }
                    : { recurrence },
                );
              }}
              className="h-8"
            >
              <option value="">Does not repeat</option>
              {RECURRENCES.map((r) => (
                <option key={r} value={r}>
                  {RECURRENCE_LABEL[r]}
                </option>
              ))}
            </Select>
          </Prop>
          <Prop icon={<Flag />} label="Priority">
            <PriorityPicker value={task.priority} onChange={(priority) => update({ priority })} />
          </Prop>
          <Prop icon={<Folder />} label="Project">
            <Select
              aria-label="Project"
              value={task.projectId ?? ''}
              onChange={(e) => update({ projectId: e.target.value || null })}
              className="h-8"
            >
              <option value="">Inbox (no project)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Prop>
          <Prop icon={<Clock />} label="Estimate">
            <Select
              aria-label="Estimate"
              value={task.estimateMinutes ?? ''}
              onChange={(e) =>
                update({ estimateMinutes: e.target.value ? Number(e.target.value) : null })
              }
              className="h-8"
            >
              <option value="">No estimate</option>
              {[...new Set([...ESTIMATES, ...(task.estimateMinutes ? [task.estimateMinutes] : [])])]
                .sort((a, b) => a - b)
                .map((m) => (
                  <option key={m} value={m}>
                    {formatMinutes(m)}
                  </option>
                ))}
            </Select>
          </Prop>
          <Prop icon={<Hash />} label="Tags">
            <TagEditor tags={task.tags} onChange={(tags) => update({ tags })} />
          </Prop>
        </dl>

        <NotesEditor value={task.notes} onSave={(notes) => update({ notes })} />
        <Subtasks task={task} />

        <p className="mt-8 text-xs text-zinc-400">
          Created {formatDistanceToNow(parseISO(task.createdAt), { addSuffix: true })}
          {task.completedAt &&
            ` · completed ${formatDistanceToNow(parseISO(task.completedAt), { addSuffix: true })}`}
        </p>
      </div>
    </div>
  );
}

function Prop({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <>
      <dt className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 [&_svg]:size-4">
        {icon}
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function TitleEditor({
  value,
  done,
  onSave,
}: {
  value: string;
  done: boolean;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the content.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  const commit = () => {
    const trimmed = draft.trim().replace(/\s+/g, ' ');
    if (!trimmed) setDraft(value);
    else if (trimmed !== value) onSave(trimmed);
  };

  return (
    <textarea
      ref={ref}
      rows={1}
      value={draft}
      aria-label="Title"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className={cn(
        'w-full resize-none overflow-hidden rounded-lg bg-transparent px-1 py-1 text-lg leading-snug font-semibold focus:bg-zinc-50 focus:outline-none dark:focus:bg-zinc-800/50',
        done && 'text-zinc-400 line-through',
      )}
    />
  );
}

function StatusPicker({
  value,
  onChange,
}: {
  value: Task['status'];
  onChange: (s: Task['status']) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Status"
      className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800"
    >
      {STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition',
            value === s
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
          )}
        >
          {STATUS_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

function PriorityPicker({
  value,
  onChange,
}: {
  value: Task['priority'];
  onChange: (p: Task['priority']) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Priority" className="flex flex-wrap gap-1">
      {[...PRIORITIES].reverse().map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          onClick={() => onChange(p)}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition',
            value === p
              ? 'border-zinc-300 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800'
              : 'border-transparent text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800',
          )}
        >
          <Flag className={cn('size-3', PRIORITY_STYLES[p].text)} aria-hidden />
          {p === 'none' ? 'None' : PRIORITY_LABEL[p]}
        </button>
      ))}
    </div>
  );
}

function TagEditor({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const next = draft
      .split(/[,\s]+/)
      .map((t) => t.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean);
    if (next.length) onChange([...new Set([...tags, ...next])]);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div className="focus-within:border-accent-500 focus-within:ring-accent-500/20 flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-zinc-200 px-1.5 py-1 focus-within:ring-2 dark:border-zinc-800">
      {tags.map((tag) => (
        <span
          key={tag}
          className="bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300 inline-flex items-center gap-0.5 rounded-md py-0.5 pr-0.5 pl-1.5 text-xs font-medium"
        >
          #{tag}
          <button
            type="button"
            aria-label={`Remove tag ${tag}`}
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="hover:bg-accent-100 dark:hover:bg-accent-900 rounded p-0.5"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
        aria-label="Add tag"
        placeholder={tags.length ? '' : 'Add tags…'}
        className="h-6 min-w-16 flex-1 bg-transparent px-1 text-sm placeholder:text-zinc-400 focus:outline-none"
      />
    </div>
  );
}

function NotesEditor({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  return (
    <div className="mt-6">
      <label
        htmlFor="task-notes"
        className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-500 uppercase"
      >
        Notes
      </label>
      <Textarea
        id="task-notes"
        value={draft}
        placeholder="Add details, links or context…"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== value && onSave(draft)}
        className="min-h-28"
      />
    </div>
  );
}

function Subtasks({ task }: { task: Task }) {
  const store = useTaskStore.getState();
  const aiEnabled = useAiEnabled();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const done = task.subtasks.filter((s) => s.completed).length;

  const add = () => {
    if (!draft.trim()) return;
    store.addSubtask(task.id, draft);
    setDraft('');
  };

  const breakdown = async () => {
    setBusy(true);
    try {
      const result = await callAi({
        action: 'breakdown',
        title: task.title,
        notes: task.notes || undefined,
      });
      store.addSubtasks(task.id, result.subtasks);
      if (!task.estimateMinutes && result.estimateMinutes) {
        store.updateTask(task.id, { estimateMinutes: result.estimateMinutes });
      }
      toast(`Nova added ${result.subtasks.length} steps`, { tone: 'success' });
    } catch (e) {
      toast(e instanceof AiError ? e.message : 'Could not break this task down.', {
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6" aria-labelledby="subtasks-heading">
      <div className="mb-2 flex items-center gap-2">
        <h3
          id="subtasks-heading"
          className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase"
        >
          <ListChecks className="size-3.5" aria-hidden />
          Subtasks
        </h3>
        {task.subtasks.length > 0 && (
          <span className="text-xs text-zinc-400 tabular-nums">
            {done}/{task.subtasks.length}
          </span>
        )}
        {aiEnabled && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto text-fuchsia-600 dark:text-fuchsia-400"
            loading={busy}
            icon={<Sparkles />}
            onClick={() => void breakdown()}
          >
            Break down with AI
          </Button>
        )}
      </div>

      {task.subtasks.length > 0 && (
        <div className="mb-2 h-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className="bg-accent-500 h-full transition-[width]"
            style={{ width: `${(done / task.subtasks.length) * 100}%` }}
          />
        </div>
      )}

      <ul className="flex flex-col">
        {task.subtasks.map((sub) => (
          <li
            key={sub.id}
            className="group flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
          >
            <TaskCheckbox
              size="sm"
              checked={sub.completed}
              priority="none"
              onToggle={() => store.toggleSubtask(task.id, sub.id)}
              label={sub.completed ? `Mark “${sub.title}” as not done` : `Complete “${sub.title}”`}
            />
            <input
              defaultValue={sub.title}
              aria-label="Subtask title"
              onBlur={(e) =>
                e.target.value !== sub.title && store.renameSubtask(task.id, sub.id, e.target.value)
              }
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              className={cn(
                'min-w-0 flex-1 bg-transparent text-sm focus:outline-none',
                sub.completed && 'text-zinc-400 line-through',
              )}
            />
            <button
              type="button"
              aria-label={`Delete subtask “${sub.title}”`}
              onClick={() => store.deleteSubtask(task.id, sub.id)}
              className="rounded p-1 text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-red-500 focus-visible:opacity-100 max-sm:opacity-60"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <form
        className="mt-1 flex items-center gap-2.5 px-1"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Plus className="size-4 text-zinc-400" aria-hidden />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a subtask"
          aria-label="New subtask"
          className="h-8 min-w-0 flex-1 bg-transparent text-sm placeholder:text-zinc-400 focus:outline-none"
        />
      </form>
    </section>
  );
}
