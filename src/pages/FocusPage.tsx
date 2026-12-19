import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Pause, Play, RotateCcw, SkipForward, Timer } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { Card } from '@/components/ui/misc';
import { cn } from '@/lib/cn';
import { instantToIsoDate } from '@/lib/dates';
import { useToday } from '@/hooks/useToday';
import { useFocusClock } from '@/features/focus/useFocusClock';
import {
  LONG_BREAK_EVERY,
  PHASE_LABEL,
  formatClock,
  phaseMinutes,
  useFocusStore,
  type FocusPhase,
} from '@/features/focus/focus-store';
import { formatMinutes } from '@/lib/format';
import { TaskCheckbox } from '@/features/tasks/components/TaskCheckbox';
import { isActive, sortTasks } from '@/features/tasks/selectors';
import { useTaskActions } from '@/features/tasks/useTaskActions';
import { useTaskStore } from '@/stores/task-store';

const PHASES: FocusPhase[] = ['focus', 'short', 'long'];
const RING_RADIUS = 120;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export default function FocusPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const focus = useFocusStore();
  const ms = useFocusClock();
  const settings = useTaskStore((s) => s.settings);
  const tasks = useTaskStore((s) => s.tasks);
  const sessions = useTaskStore((s) => s.focusSessions);
  const { toggle } = useTaskActions();

  // "Focus on this task" links pass ?task=<id>.
  const linkedTask = params.get('task');
  useEffect(() => {
    if (!linkedTask) return;
    useFocusStore.getState().setTask(linkedTask);
    setParams({}, { replace: true });
  }, [linkedTask, setParams]);

  const openTasks = useMemo(() => sortTasks(tasks.filter(isActive)), [tasks]);
  const task = tasks.find((t) => t.id === focus.taskId);
  const todaySessions = sessions.filter((s) => instantToIsoDate(s.completedAt) === today);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0);
  const taskMinutes = task
    ? sessions.filter((s) => s.taskId === task.id).reduce((sum, s) => sum + s.minutes, 0)
    : 0;

  const total = phaseMinutes(focus.phase, settings) * 60_000;
  const progress = total ? 1 - ms / total : 0;
  const running = focus.status === 'running';

  const start = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
    focus.start();
  };

  return (
    <Page
      title="Focus"
      icon={<Timer className="text-rose-500" />}
      subtitle="Work in focused sprints with short breaks in between."
    >
      <Card className="flex flex-col items-center px-4 py-8 sm:py-10">
        <div
          role="tablist"
          aria-label="Timer mode"
          className="flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800"
        >
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={focus.phase === p}
              onClick={() => focus.setPhase(p)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition sm:px-4 sm:text-sm',
                focus.phase === p
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100',
              )}
            >
              {PHASE_LABEL[p]}
            </button>
          ))}
        </div>

        <div className="relative my-8 size-64 sm:size-72">
          <svg viewBox="0 0 260 260" className="size-full -rotate-90" aria-hidden>
            <circle
              cx="130"
              cy="130"
              r={RING_RADIUS}
              className="fill-none stroke-zinc-100 dark:stroke-zinc-800"
              strokeWidth="10"
            />
            <circle
              cx="130"
              cy="130"
              r={RING_RADIUS}
              className={cn(
                'fill-none transition-[stroke-dashoffset] duration-300',
                focus.phase === 'focus' ? 'stroke-rose-500' : 'stroke-emerald-500',
              )}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - progress)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="text-6xl font-semibold tracking-tight tabular-nums"
              role="timer"
              aria-live="off"
            >
              {formatClock(ms)}
            </span>
            <span className="mt-1 text-sm text-zinc-500">
              {focus.status === 'paused' ? 'Paused' : PHASE_LABEL[focus.phase]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Reset timer"
            onClick={focus.reset}
            disabled={focus.status === 'idle'}
          >
            <RotateCcw />
          </Button>
          <Button
            variant="primary"
            className="h-12 min-w-36 rounded-full text-base"
            icon={running ? <Pause /> : <Play />}
            onClick={running ? focus.pause : start}
          >
            {running ? 'Pause' : focus.status === 'paused' ? 'Resume' : 'Start'}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Skip to next phase" onClick={focus.skip}>
            <SkipForward />
          </Button>
        </div>

        <div
          className="mt-6 flex items-center gap-1.5"
          aria-label={`${focus.focusCount % LONG_BREAK_EVERY} of ${LONG_BREAK_EVERY} sessions before a long break`}
        >
          {Array.from({ length: LONG_BREAK_EVERY }, (_, i) => (
            <span
              key={i}
              className={cn(
                'size-2 rounded-full',
                i < focus.focusCount % LONG_BREAK_EVERY ||
                  (focus.phase === 'long' && focus.focusCount > 0)
                  ? 'bg-rose-500'
                  : 'bg-zinc-200 dark:bg-zinc-700',
              )}
            />
          ))}
        </div>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto]">
        <Card className="p-4">
          <label
            htmlFor="focus-task"
            className="text-xs font-semibold tracking-wide text-zinc-500 uppercase"
          >
            Working on
          </label>
          <Select
            id="focus-task"
            className="mt-2"
            value={focus.taskId ?? ''}
            onChange={(e) => focus.setTask(e.target.value || null)}
          >
            <option value="">No specific task</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
          {task && (
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/50">
              <TaskCheckbox
                checked={task.status === 'done'}
                priority={task.priority}
                onToggle={() => toggle(task.id)}
                label={`Complete “${task.title}”`}
              />
              <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>
              {taskMinutes > 0 && (
                <span className="text-xs text-zinc-500">{formatMinutes(taskMinutes)} focused</span>
              )}
            </div>
          )}
        </Card>
        <Card className="flex gap-6 p-4 sm:flex-col sm:gap-3">
          <Stat label="Sessions today" value={String(todaySessions.length)} />
          <Stat label="Focused today" value={formatMinutes(todayMinutes)} />
        </Card>
      </div>
    </Page>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-zinc-500">{label}</div>
    </div>
  );
}
