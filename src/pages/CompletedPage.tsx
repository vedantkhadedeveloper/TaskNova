import { useMemo } from 'react';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/misc';
import { formatDueDate, instantToIsoDate } from '@/lib/dates';
import { TaskSection } from '@/features/tasks/components/TaskSection';
import { selectCompleted } from '@/features/tasks/selectors';
import type { Task } from '@/features/tasks/types';
import { useTaskStore } from '@/stores/task-store';
import { toast } from '@/stores/ui-store';

export function CompletedPage() {
  const tasks = useTaskStore((s) => s.tasks);
  const clearCompleted = useTaskStore((s) => s.clearCompleted);
  const restoreTask = useTaskStore((s) => s.restoreTask);

  const byDay = useMemo(() => {
    const groups = new Map<string, Task[]>();
    for (const task of selectCompleted(tasks)) {
      const day = instantToIsoDate(task.completedAt ?? task.updatedAt);
      groups.set(day, [...(groups.get(day) ?? []), task]);
    }
    return [...groups.entries()];
  }, [tasks]);

  const clear = () => {
    const removed = clearCompleted();
    toast(`Deleted ${removed.length} completed task${removed.length === 1 ? '' : 's'}`, {
      action: { label: 'Undo', onClick: () => removed.forEach(restoreTask) },
      duration: 8000,
    });
  };

  return (
    <Page
      title="Completed"
      icon={<CheckCircle2 className="text-emerald-500" />}
      subtitle="Everything you have finished, newest first."
      actions={
        byDay.length > 0 && (
          <Button variant="ghost" size="sm" icon={<Trash2 />} onClick={clear}>
            Clear all
          </Button>
        )
      }
    >
      {byDay.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 />}
          title="Nothing completed yet"
          description="Tasks you finish show up here."
        />
      ) : (
        byDay.map(([day, list]) => (
          <TaskSection key={day} title={formatDueDate(day)} tasks={list} />
        ))
      )}
    </Page>
  );
}
