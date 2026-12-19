import { useMemo } from 'react';
import { format } from 'date-fns';
import { CalendarCheck, Flame, PartyPopper, Star } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/misc';
import { useToday } from '@/hooks/useToday';
import { fromIsoDate, instantToIsoDate } from '@/lib/dates';
import { DayPlanCard } from '@/features/ai/DayPlanCard';
import { QuickAdd } from '@/features/tasks/components/QuickAdd';
import { TaskSection } from '@/features/tasks/components/TaskSection';
import { currentStreak, selectToday } from '@/features/tasks/selectors';
import { useTaskStore } from '@/stores/task-store';
import { toast } from '@/stores/ui-store';

function greeting(hour: number): string {
  if (hour < 5) return 'Working late';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function TodayPage() {
  const today = useToday();
  const tasks = useTaskStore((s) => s.tasks);
  const dailyGoal = useTaskStore((s) => s.settings.dailyGoal);
  const updateTask = useTaskStore((s) => s.updateTask);

  const { overdue, today: dueToday } = useMemo(() => selectToday(tasks, today), [tasks, today]);
  const doneToday = useMemo(
    () =>
      tasks
        .filter((t) => t.completedAt && instantToIsoDate(t.completedAt) === today)
        .sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1)),
    [tasks, today],
  );
  const streak = useMemo(() => currentStreak(tasks), [tasks]);

  const rescheduleOverdue = () => {
    const ids = overdue.map((t) => ({ id: t.id, dueDate: t.dueDate }));
    for (const { id } of ids) updateTask(id, { dueDate: today });
    toast(`Moved ${ids.length} task${ids.length === 1 ? '' : 's'} to today`, {
      tone: 'success',
      action: {
        label: 'Undo',
        onClick: () => ids.forEach(({ id, dueDate }) => updateTask(id, { dueDate })),
      },
    });
  };

  const nothingOpen = overdue.length === 0 && dueToday.length === 0;

  return (
    <Page
      title="Today"
      icon={<Star className="text-amber-500" />}
      subtitle={`${greeting(new Date().getHours())} · ${format(fromIsoDate(today), 'EEEE, MMMM d')}`}
    >
      <ProgressStrip done={doneToday.length} goal={dailyGoal} streak={streak} />
      <QuickAdd defaults={{ dueDate: today }} className="mb-6" />
      <DayPlanCard today={today} />

      <TaskSection
        title="Overdue"
        tone="danger"
        tasks={overdue}
        action={
          <Button variant="ghost" size="sm" onClick={rescheduleOverdue}>
            Move to today
          </Button>
        }
      />
      <TaskSection title="Today" tasks={dueToday} hideDate />

      {nothingOpen && (
        <EmptyState
          icon={doneToday.length ? <PartyPopper /> : <CalendarCheck />}
          title={doneToday.length ? 'All done for today!' : 'Nothing due today'}
          description={
            doneToday.length
              ? 'You cleared your list. Take a break or pull something from Upcoming.'
              : 'Add a task above, or press N anywhere.'
          }
        />
      )}

      <TaskSection title="Completed today" tasks={doneToday} defaultOpen={false} hideDate />
    </Page>
  );
}

function ProgressStrip({ done, goal, streak }: { done: number; goal: number; streak: number }) {
  const pct = Math.min(100, Math.round((done / goal) * 100));
  return (
    <div className="mb-5 flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">Daily goal</span>
          <span className="text-zinc-500 tabular-nums">
            {done}/{goal} done
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
          role="progressbar"
          aria-label="Daily goal progress"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={goal}
        >
          <div
            className="from-accent-500 h-full rounded-full bg-gradient-to-r to-fuchsia-500 transition-[width] duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <div
        className="flex items-center gap-1.5 border-l border-zinc-200 pl-4 text-sm dark:border-zinc-800"
        title="Days in a row with at least one completed task"
      >
        <Flame
          className={
            streak > 0 ? 'size-4 text-orange-500' : 'size-4 text-zinc-300 dark:text-zinc-600'
          }
          aria-hidden
        />
        <span className="font-semibold tabular-nums">{streak}</span>
        <span className="text-xs text-zinc-500">day streak</span>
      </div>
    </div>
  );
}
