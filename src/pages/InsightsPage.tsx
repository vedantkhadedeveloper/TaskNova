import { useMemo, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { AlertTriangle, BarChart3, CheckCircle2, Flame, Timer, Trophy } from 'lucide-react';
import { Page } from '@/components/Page';
import { Card } from '@/components/ui/misc';
import { cn } from '@/lib/cn';
import { fromIsoDate, instantToIsoDate, lastNDays } from '@/lib/dates';
import { useToday } from '@/hooks/useToday';
import { BarChart, type BarDatum } from '@/features/insights/BarChart';
import { formatMinutes } from '@/lib/format';
import {
  completedPerDay,
  currentStreak,
  isActive,
  isOverdue,
  longestStreak,
} from '@/features/tasks/selectors';
import { PROJECT_DOT } from '@/features/tasks/styles';
import { useTaskStore } from '@/stores/task-store';

const RANGES = [7, 14, 30] as const;

function toBars(rows: Array<{ date: string; count: number }>): BarDatum[] {
  return rows.map(({ date, count }) => {
    const d = fromIsoDate(date);
    return {
      key: date,
      label: rows.length > 14 ? format(d, 'd') : format(d, 'EEEEEE'),
      fullLabel: format(d, 'EEEE, MMM d'),
      value: count,
    };
  });
}

export default function InsightsPage() {
  const today = useToday();
  const tasks = useTaskStore((s) => s.tasks);
  const projects = useTaskStore((s) => s.projects);
  const sessions = useTaskStore((s) => s.focusSessions);
  const [range, setRange] = useState<(typeof RANGES)[number]>(14);

  const stats = useMemo(() => {
    const perDay = completedPerDay(tasks, range);
    const completedInRange = perDay.reduce((sum, d) => sum + d.count, 0);

    const focusByDay = new Map<string, number>();
    for (const s of sessions) {
      const day = instantToIsoDate(s.completedAt);
      focusByDay.set(day, (focusByDay.get(day) ?? 0) + s.minutes);
    }
    const focusRows = lastNDays(range).map((date) => ({ date, count: focusByDay.get(date) ?? 0 }));
    const focusInRange = focusRows.reduce((sum, d) => sum + d.count, 0);

    const open = tasks.filter(isActive);
    const projectRows = projects
      .map((p) => {
        const all = tasks.filter((t) => t.projectId === p.id);
        const done = all.filter((t) => t.status === 'done').length;
        return { project: p, total: all.length, done };
      })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);

    return {
      perDay: toBars(perDay),
      completedInRange,
      focus: toBars(focusRows),
      focusInRange,
      streak: currentStreak(tasks),
      best: longestStreak(tasks),
      open: open.length,
      overdue: open.filter((t) => isOverdue(t, today)).length,
      projectRows,
      totalDone: tasks.length - open.length,
    };
  }, [tasks, projects, sessions, range, today]);

  return (
    <Page
      wide
      title="Insights"
      icon={<BarChart3 className="text-emerald-500" />}
      subtitle="How your work is going, computed on this device."
      actions={
        <div
          role="radiogroup"
          aria-label="Time range"
          className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800"
        >
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={range === r}
              onClick={() => setRange(r)}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition',
                range === r
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100',
              )}
            >
              {r} days
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={<CheckCircle2 className="text-emerald-500" />}
          label={`Completed · ${range}d`}
          value={stats.completedInRange}
        />
        <StatTile
          icon={<Flame className="text-orange-500" />}
          label="Current streak"
          value={`${stats.streak}d`}
          hint={`Best ${stats.best}d`}
        />
        <StatTile
          icon={<Timer className="text-rose-500" />}
          label={`Focus · ${range}d`}
          value={formatMinutes(stats.focusInRange)}
        />
        <StatTile
          icon={<AlertTriangle className={stats.overdue ? 'text-red-500' : 'text-zinc-400'} />}
          label="Open tasks"
          value={stats.open}
          hint={stats.overdue ? `${stats.overdue} overdue` : 'None overdue'}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <ChartHeader
            title="Tasks completed"
            value={`${stats.completedInRange} in ${range} days`}
          />
          <BarChart
            data={stats.perDay}
            caption={`Tasks completed per day over the last ${range} days`}
            highlightKey={today}
            formatValue={(v) => `${v} task${v === 1 ? '' : 's'}`}
          />
        </Card>
        <Card className="p-5">
          <ChartHeader
            title="Focus time"
            value={`${formatMinutes(stats.focusInRange)} in ${range} days`}
          />
          <BarChart
            data={stats.focus}
            caption={`Focus minutes per day over the last ${range} days`}
            highlightKey={today}
            formatValue={formatMinutes}
          />
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <Trophy className="size-4 text-amber-500" aria-hidden /> Project progress
        </h2>
        {stats.projectRows.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Create projects and add tasks to see progress here.
          </p>
        ) : (
          <ul className="space-y-3">
            {stats.projectRows.map(({ project, total, done }) => (
              <li
                key={project.id}
                className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn('size-2 shrink-0 rounded-full', PROJECT_DOT[project.color])}
                    aria-hidden
                  />
                  <span className="truncate">{project.name}</span>
                </span>
                <div
                  className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                  role="progressbar"
                  aria-label={`${project.name} progress`}
                  aria-valuenow={done}
                  aria-valuemax={total}
                >
                  <div
                    className="bg-accent-500 h-full rounded-full"
                    style={{ width: `${(done / total) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {done}/{total}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}

function ChartHeader({ title, value }: { title: string; value: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <span className="text-xs text-zinc-500 tabular-nums">{value}</span>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-zinc-500 [&_svg]:size-4">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-zinc-500">{hint}</div>}
    </Card>
  );
}
