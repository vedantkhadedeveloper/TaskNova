import { useMemo, useState } from 'react';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import type { TriageSuggestion } from '@shared/ai-contract';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/misc';
import { useAiEnabled } from '@/hooks/useAiStatus';
import { AiError, callAi } from '@/lib/ai-client';
import { cn } from '@/lib/cn';
import { formatDueDate, todayIso, userTimeZone } from '@/lib/dates';
import { plural } from '@/lib/format';
import { PRIORITY_STYLES, PROJECT_DOT } from '@/features/tasks/styles';
import { PRIORITY_LABEL, type Task, type TaskPatch } from '@/features/tasks/types';
import { useTaskStore } from '@/stores/task-store';
import { toast } from '@/stores/ui-store';
import { toTaskContext } from './context';
import { suggestionPatch } from './triage';

/** At most this many inbox tasks are sent in one triage request. */
const TRIAGE_BATCH = 30;

interface Row {
  task: Task;
  patch: TaskPatch;
  reason: string;
}

/** "Triage with Nova": suggested priority, date and project for each inbox task. */
export function InboxTriage({ inbox }: { inbox: readonly Task[] }) {
  const aiEnabled = useAiEnabled();
  const projects = useTaskStore((s) => s.projects);
  const tasks = useTaskStore((s) => s.tasks);
  const updateTask = useTaskStore((s) => s.updateTask);
  const [suggestions, setSuggestions] = useState<TriageSuggestion[] | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);

  // Resolve against live tasks, dropping rows that no longer change anything.
  const rows = useMemo<Row[]>(() => {
    if (!suggestions) return [];
    const byId = new Map(tasks.map((t) => [t.id, t]));
    return suggestions.flatMap((s) => {
      const task = byId.get(s.id);
      if (!task || task.status === 'done' || dismissed.has(s.id)) return [];
      const patch = suggestionPatch(task, s);
      return Object.keys(patch).length ? [{ task, patch, reason: s.reason }] : [];
    });
  }, [suggestions, tasks, dismissed]);

  if (!aiEnabled || inbox.length === 0) return null;

  const run = async () => {
    setBusy(true);
    try {
      const result = await callAi({
        action: 'triage',
        today: todayIso(),
        timeZone: userTimeZone(),
        tasks: inbox.slice(0, TRIAGE_BATCH).map(toTaskContext),
        projects: projects.map((p) => ({ id: p.id, name: p.name.slice(0, 100) })),
      });
      setDismissed(new Set());
      setSuggestions(result.suggestions);
      const changes = result.suggestions.filter((s) => {
        const task = inbox.find((t) => t.id === s.id);
        return task && Object.keys(suggestionPatch(task, s)).length > 0;
      }).length;
      if (changes === 0) toast('Nova thinks your inbox looks good as it is.', { tone: 'success' });
    } catch (e) {
      toast(e instanceof AiError ? e.message : 'Could not triage the inbox.', { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const accept = (row: Row) => {
    updateTask(row.task.id, row.patch);
    setDismissed((d) => new Set(d).add(row.task.id));
  };

  const acceptAll = () => {
    const before = rows.map(({ task }) => ({
      id: task.id,
      patch: {
        priority: task.priority,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        projectId: task.projectId,
      },
    }));
    rows.forEach(accept);
    toast(`Applied ${plural(before.length, 'suggestion')}`, {
      tone: 'success',
      action: {
        label: 'Undo',
        onClick: () => before.forEach(({ id, patch }) => updateTask(id, patch)),
      },
    });
  };

  const projectName = (id: string) => projects.find((p) => p.id === id);

  return (
    <section className="mb-6" aria-label="Inbox triage">
      {rows.length === 0 ? (
        <Button
          variant="secondary"
          size="sm"
          loading={busy}
          icon={<Sparkles className="text-fuchsia-500" />}
          onClick={() => void run()}
        >
          Triage with Nova
        </Button>
      ) : (
        <div className="animate-fade-in border-accent-200/70 from-accent-50 dark:border-accent-900/60 dark:from-accent-950/50 rounded-2xl border bg-gradient-to-br to-fuchsia-50 p-4 dark:to-fuchsia-950/30">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Sparkles className="size-4 text-fuchsia-500" aria-hidden />
            <h2 className="text-sm font-semibold">Nova suggests {plural(rows.length, 'change')}</h2>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setSuggestions(null)}>
                Dismiss
              </Button>
              <Button variant="ai" size="sm" icon={<Check />} onClick={acceptAll}>
                Apply all
              </Button>
            </div>
          </div>
          <ul className="flex flex-col gap-1.5">
            {rows.map((row) => {
              const project = row.patch.projectId ? projectName(row.patch.projectId) : undefined;
              return (
                <li
                  key={row.task.id}
                  className="flex items-start gap-3 rounded-xl bg-white/80 px-3 py-2.5 ring-1 ring-zinc-900/5 dark:bg-zinc-900/70 dark:ring-white/5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{row.task.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <ArrowRight className="size-3 text-zinc-400" aria-hidden />
                      {row.patch.priority && (
                        <Badge
                          className={cn(
                            'bg-zinc-100 dark:bg-zinc-800',
                            PRIORITY_STYLES[row.patch.priority].text,
                          )}
                        >
                          {PRIORITY_LABEL[row.patch.priority]} priority
                        </Badge>
                      )}
                      {row.patch.dueDate && (
                        <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Due {formatDueDate(row.patch.dueDate)}
                        </Badge>
                      )}
                      {project && (
                        <Badge>
                          <span
                            className={cn('size-2 rounded-full', PROJECT_DOT[project.color])}
                            aria-hidden
                          />
                          {project.name}
                        </Badge>
                      )}
                      {row.reason && <span className="text-xs text-zinc-500">{row.reason}</span>}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Skip suggestion for “${row.task.title}”`}
                    onClick={() => setDismissed((d) => new Set(d).add(row.task.id))}
                  >
                    <X />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    aria-label={`Apply suggestion for “${row.task.title}”`}
                    onClick={() => accept(row)}
                  >
                    <Check />
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
