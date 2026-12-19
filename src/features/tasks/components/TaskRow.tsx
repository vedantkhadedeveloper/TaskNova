import { memo } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { useUiStore } from '@/stores/ui-store';
import type { Task } from '../types';
import { useTaskActions } from '../useTaskActions';
import { TaskCheckbox } from './TaskCheckbox';
import { TaskMeta } from './TaskMeta';

export const TaskRow = memo(function TaskRow({
  task,
  hideDate,
  hideProject,
}: {
  task: Task;
  hideDate?: boolean;
  hideProject?: boolean;
}) {
  const selectTask = useUiStore((s) => s.selectTask);
  const { toggle, remove } = useTaskActions();
  const done = task.status === 'done';

  return (
    <li className="group relative" data-task-id={task.id}>
      <div
        className={cn(
          'flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white dark:hover:bg-zinc-900',
          'has-[button.task-open:focus-visible]:bg-white dark:has-[button.task-open:focus-visible]:bg-zinc-900',
        )}
      >
        <div className="pt-0.5">
          <TaskCheckbox
            checked={done}
            priority={task.priority}
            onToggle={() => toggle(task.id)}
            label={done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`}
          />
        </div>
        <button
          type="button"
          className="task-open min-w-0 flex-1 text-left focus-visible:outline-none"
          onClick={() => selectTask(task.id)}
        >
          <span
            className={cn(
              'block text-sm leading-5 break-words',
              done &&
                'text-zinc-400 line-through decoration-zinc-300 dark:text-zinc-500 dark:decoration-zinc-600',
            )}
          >
            {task.title}
          </span>
          {task.status === 'in_progress' && (
            <span className="text-accent-600 dark:text-accent-400 mt-0.5 inline-block text-[11px] font-medium">
              In progress
            </span>
          )}
          <TaskMeta task={task} hideDate={hideDate} hideProject={hideProject} />
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete “${task.title}”`}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-60"
          onClick={() => remove(task.id)}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
});

export function TaskList({
  tasks,
  hideDate,
  hideProject,
}: {
  tasks: readonly Task[];
  hideDate?: boolean;
  hideProject?: boolean;
}) {
  return (
    <ul className="flex flex-col">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} hideDate={hideDate} hideProject={hideProject} />
      ))}
    </ul>
  );
}
