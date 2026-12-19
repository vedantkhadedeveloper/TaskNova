import { useEffect } from 'react';
import { truncate } from '@/lib/format';
import { formatTime } from '@/lib/dates';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';
import { dueReminders, reminderKey } from './due-reminders';

const CHECK_EVERY_MS = 20_000;
const STORAGE_KEY = 'tasknova-reminded';

function loadAnnounced(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Announces tasks when their due time arrives, while the app is open. */
export function useDueReminders() {
  const enabled = useTaskStore((s) => s.settings.reminders);

  useEffect(() => {
    if (!enabled) return;
    const announced = loadAnnounced();

    const check = () => {
      const due = dueReminders(useTaskStore.getState().tasks, new Date(), announced);
      for (const task of due) {
        announced.add(reminderKey(task));
        const message = `Due now: ${truncate(task.title, 60)}`;
        toast(message, {
          duration: 12_000,
          action: { label: 'Open', onClick: () => useUiStore.getState().selectTask(task.id) },
        });
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
          const n = new Notification('TaskNova', {
            body: `${task.title} · ${formatTime(task.dueTime!)}`,
            icon: '/favicon.svg',
            tag: reminderKey(task),
          });
          n.onclick = () => {
            window.focus();
            useUiStore.getState().selectTask(task.id);
          };
        }
      }
      if (due.length)
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...announced].slice(-500)));
    };

    check();
    const id = window.setInterval(check, CHECK_EVERY_MS);
    return () => window.clearInterval(id);
  }, [enabled]);
}
