import { AlarmClock, Calendar, Flag, ListChecks, Repeat, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/misc';
import { formatMinutes } from '@/lib/format';
import { cn } from '@/lib/cn';
import { daysFromToday, formatDueDate, formatTime } from '@/lib/dates';
import { useTaskStore } from '@/stores/task-store';
import { PRIORITY_STYLES, PROJECT_DOT } from '../styles';
import { PRIORITY_LABEL, RECURRENCE_LABEL, type Task } from '../types';

/** The compact row of chips under a task title. Renders nothing when there is nothing to show. */
export function TaskMeta({
  task,
  hideDate,
  hideProject,
}: {
  task: Task;
  hideDate?: boolean;
  hideProject?: boolean;
}) {
  const project = useTaskStore((s) =>
    task.projectId ? s.projects.find((p) => p.id === task.projectId) : undefined,
  );
  const done = task.status === 'done';
  const diff = task.dueDate ? daysFromToday(task.dueDate) : null;
  const subtasksDone = task.subtasks.filter((s) => s.completed).length;

  const items = [
    task.dueDate && !hideDate && (
      <span
        key="due"
        className={cn(
          'inline-flex items-center gap-1',
          !done && diff !== null && diff < 0 && 'font-medium text-red-600 dark:text-red-400',
          !done && diff === 0 && 'font-medium text-emerald-600 dark:text-emerald-400',
        )}
      >
        <Calendar className="size-3" aria-hidden />
        {formatDueDate(task.dueDate)}
        {task.dueTime && ` · ${formatTime(task.dueTime)}`}
      </span>
    ),
    task.dueTime && hideDate && (
      <span key="time" className="inline-flex items-center gap-1">
        <AlarmClock className="size-3" aria-hidden />
        {formatTime(task.dueTime)}
      </span>
    ),
    task.recurrence && (
      <span
        key="repeat"
        className="inline-flex items-center gap-1"
        title={RECURRENCE_LABEL[task.recurrence]}
      >
        <Repeat className="size-3" aria-hidden />
        <span className="sr-only">{RECURRENCE_LABEL[task.recurrence]}</span>
      </span>
    ),
    task.priority !== 'none' && (
      <span
        key="prio"
        className={cn('inline-flex items-center gap-1', PRIORITY_STYLES[task.priority].text)}
      >
        <Flag className="size-3" aria-hidden />
        <span className="sr-only">Priority:</span>
        {PRIORITY_LABEL[task.priority]}
      </span>
    ),
    task.subtasks.length > 0 && (
      <span key="subs" className="inline-flex items-center gap-1 tabular-nums">
        <ListChecks className="size-3" aria-hidden />
        {subtasksDone}/{task.subtasks.length}
      </span>
    ),
    task.estimateMinutes && (
      <span key="est" className="inline-flex items-center gap-1">
        <Timer className="size-3" aria-hidden />
        {formatMinutes(task.estimateMinutes)}
      </span>
    ),
    project && !hideProject && (
      <span key="proj" className="inline-flex items-center gap-1.5">
        <span className={cn('size-2 rounded-full', PROJECT_DOT[project.color])} aria-hidden />
        {project.name}
      </span>
    ),
    ...task.tags.map((tag) => (
      <Badge
        key={`tag-${tag}`}
        className="bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300"
      >
        #{tag}
      </Badge>
    )),
  ].filter(Boolean);

  if (items.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
      {items}
    </div>
  );
}
