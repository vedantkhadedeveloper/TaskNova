import { useMemo, useRef, useState } from 'react';
import { Lightbulb, RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { useAiEnabled } from '@/hooks/useAiStatus';
import { AiError, callAi } from '@/lib/ai-client';
import { userTimeZone } from '@/lib/dates';
import { TaskList } from '@/features/tasks/components/TaskRow';
import { formatMinutes } from '@/lib/format';
import { isActive } from '@/features/tasks/selectors';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';
import { openTaskContext } from './context';

const BUDGETS = [60, 120, 240, 360, 480] as const;

/** "Plan my day": Nova picks and orders today's work within a time budget. */
export function DayPlanCard({ today }: { today: string }) {
  const aiEnabled = useAiEnabled();
  const tasks = useTaskStore((s) => s.tasks);
  const plan = useUiStore((s) => s.dayPlan);
  const setDayPlan = useUiStore((s) => s.setDayPlan);
  const [budget, setBudget] = useState<number>(240);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const openCount = useMemo(() => tasks.filter(isActive).length, [tasks]);
  const current = plan?.date === today ? plan : null;

  // Resolve ids against live data, so completed tasks show as done and deleted ones disappear.
  const planned = useMemo(() => {
    if (!current) return [];
    const byId = new Map(tasks.map((t) => [t.id, t]));
    return current.orderedTaskIds.flatMap((id) => byId.get(id) ?? []);
  }, [current, tasks]);

  if (aiEnabled === false || (aiEnabled === null && !current)) return null;

  const generate = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setError(null);
    try {
      const result = await callAi(
        {
          action: 'plan',
          today,
          timeZone: userTimeZone(),
          availableMinutes: budget,
          tasks: openTaskContext(useTaskStore.getState().tasks),
        },
        controller.signal,
      );
      setDayPlan({ date: today, ...result });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError(e instanceof AiError ? e.message : 'Could not build a plan. Try again.');
    } finally {
      if (abortRef.current === controller) setBusy(false);
    }
  };

  const remaining = planned.filter(isActive);
  const minutesLeft = remaining.reduce((sum, t) => sum + (t.estimateMinutes ?? 0), 0);

  return (
    <section
      aria-labelledby="plan-heading"
      className="border-accent-200/70 from-accent-50 dark:border-accent-900/60 dark:from-accent-950/60 relative mb-8 overflow-hidden rounded-2xl border bg-gradient-to-br via-white to-fuchsia-50 p-5 dark:via-zinc-900 dark:to-fuchsia-950/40"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="from-accent-500 flex size-9 items-center justify-center rounded-xl bg-gradient-to-br to-fuchsia-500 text-white shadow-sm">
          <Sparkles className="size-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="plan-heading" className="text-sm font-semibold">
            {current ? 'Your plan for today' : 'Plan my day with Nova'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {current
              ? `${remaining.length} of ${planned.length} left${minutesLeft ? ` · about ${formatMinutes(minutesLeft)}` : ''}`
              : `Nova orders your ${openCount} open tasks into a realistic plan.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="plan-budget">
            Time available
          </label>
          <Select
            id="plan-budget"
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="h-8 w-auto bg-white/80 text-xs dark:bg-zinc-900/80"
            disabled={busy}
          >
            {BUDGETS.map((m) => (
              <option key={m} value={m}>
                {formatMinutes(m)} available
              </option>
            ))}
          </Select>
          <Button
            variant="ai"
            size="sm"
            loading={busy}
            disabled={openCount === 0}
            icon={current ? <RefreshCw /> : <Sparkles />}
            onClick={() => void generate()}
          >
            {current ? 'Re-plan' : 'Plan'}
          </Button>
          {current && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss plan"
              onClick={() => setDayPlan(null)}
            >
              <X />
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {current && (
        <div className="animate-fade-in mt-4">
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {current.summary}
          </p>
          {planned.length > 0 && (
            <div className="mt-3 rounded-xl bg-white/70 p-1 ring-1 ring-zinc-900/5 dark:bg-zinc-900/60 dark:ring-white/5">
              <TaskList tasks={planned} />
            </div>
          )}
          {current.tips.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {current.tips.map((tip) => (
                <li key={tip} className="flex gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <Lightbulb className="mt-px size-3.5 shrink-0 text-amber-500" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
