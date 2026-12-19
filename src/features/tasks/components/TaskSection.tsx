import { useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Task } from '../types';
import { TaskList } from './TaskRow';

/** A titled, collapsible group of tasks. */
export function TaskSection({
  title,
  tasks,
  action,
  tone,
  hideDate,
  hideProject,
  defaultOpen = true,
  empty,
}: {
  title: ReactNode;
  tasks: readonly Task[];
  action?: ReactNode;
  tone?: 'danger';
  hideDate?: boolean;
  hideProject?: boolean;
  defaultOpen?: boolean;
  /** Rendered when there are no tasks; the section is hidden when omitted. */
  empty?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (tasks.length === 0 && !empty) return null;

  return (
    <section className="mb-6">
      <div className="mb-1 flex items-center gap-2 border-b border-zinc-200/70 pb-1.5 dark:border-zinc-800/70">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pr-1 text-left text-sm font-semibold"
        >
          <ChevronRight
            className={cn('size-4 text-zinc-400 transition-transform', open && 'rotate-90')}
            aria-hidden
          />
          <span className={cn('truncate', tone === 'danger' && 'text-red-600 dark:text-red-400')}>
            {title}
          </span>
          <span className="text-xs font-normal text-zinc-400 tabular-nums">{tasks.length}</span>
        </button>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {open &&
        (tasks.length === 0 ? (
          <div className="px-3 py-3 text-sm text-zinc-400">{empty}</div>
        ) : (
          <TaskList tasks={tasks} hideDate={hideDate} hideProject={hideProject} />
        ))}
    </section>
  );
}
