import { useCallback } from 'react';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';
import { formatDueDate } from '@/lib/dates';
import { truncate } from '@/lib/format';

/** Task mutations that need user feedback (toasts, undo). */
export function useTaskActions() {
  const completeTask = useTaskStore((s) => s.completeTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const restoreTask = useTaskStore((s) => s.restoreTask);

  const remove = useCallback(
    (id: string) => {
      const removed = deleteTask(id);
      if (!removed) return;
      if (useUiStore.getState().selectedTaskId === id) useUiStore.getState().selectTask(null);
      toast(`Deleted “${truncate(removed.title)}”`, {
        action: { label: 'Undo', onClick: () => restoreTask(removed) },
      });
    },
    [deleteTask, restoreTask],
  );

  const toggle = useCallback(
    (id: string) => {
      const before = useTaskStore.getState().tasks.find((t) => t.id === id);
      const next = completeTask(id);
      if (before && before.status !== 'done') {
        const undo = () => {
          const store = useTaskStore.getState();
          store.updateTask(id, { status: before.status, recurrence: before.recurrence });
          if (next) store.deleteTask(next.id);
        };
        toast(
          next?.dueDate
            ? `Completed “${truncate(before.title)}” · next on ${formatDueDate(next.dueDate)}`
            : `Completed “${truncate(before.title)}”`,
          { tone: 'success', duration: 4000, action: { label: 'Undo', onClick: undo } },
        );
      }
    },
    [completeTask],
  );

  return { remove, toggle };
}
