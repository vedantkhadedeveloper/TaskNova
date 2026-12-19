import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { useToday } from '@/hooks/useToday';
import { formatDueDate, fromIsoDate } from '@/lib/dates';
import { format } from 'date-fns';
import { TaskSection } from '@/features/tasks/components/TaskSection';
import { selectUpcoming } from '@/features/tasks/selectors';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';

export function UpcomingPage() {
  const today = useToday();
  const tasks = useTaskStore((s) => s.tasks);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const { groups, later } = useMemo(() => selectUpcoming(tasks, today, 7), [tasks, today]);

  return (
    <Page
      title="Upcoming"
      icon={<CalendarDays className="text-violet-500" />}
      subtitle="The next seven days, then everything after."
    >
      {groups.map((group) => (
        <TaskSection
          key={group.date}
          title={
            <>
              {formatDueDate(group.date)}
              <span className="ml-2 font-normal text-zinc-400">
                {format(fromIsoDate(group.date), 'MMM d')}
              </span>
            </>
          }
          tasks={group.tasks}
          hideDate
          empty="Nothing scheduled."
          action={
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Add task on ${formatDueDate(group.date)}`}
              onClick={() => openQuickAdd({ dueDate: group.date })}
            >
              Add
            </Button>
          }
        />
      ))}
      <TaskSection title="Later" tasks={later} />
    </Page>
  );
}
