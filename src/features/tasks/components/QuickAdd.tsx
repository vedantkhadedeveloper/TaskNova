import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { CornerDownLeft, Plus, Repeat, Sparkles } from 'lucide-react';
import type { TaskDraft } from '@shared/ai-contract';
import { Button } from '@/components/ui/Button';
import { Badge, Kbd } from '@/components/ui/misc';
import { useAiEnabled } from '@/hooks/useAiStatus';
import { modKey } from '@/hooks/useHotkeys';
import { AiError, callAi } from '@/lib/ai-client';
import { cn } from '@/lib/cn';
import { formatDueDate, formatTime, todayIso, userTimeZone } from '@/lib/dates';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore, type QuickAddDefaults } from '@/stores/ui-store';
import { parseQuickAdd } from '../parse-quick-add';
import { PRIORITY_STYLES } from '../styles';
import { PRIORITY_LABEL, RECURRENCE_LABEL, type NewTask } from '../types';
import { formatMinutes } from '@/lib/format';

interface QuickAddProps {
  defaults?: QuickAddDefaults;
  autoFocus?: boolean;
  /** Called after tasks are created (e.g. to close a dialog). */
  onCreated?: (count: number) => void;
  placeholder?: string;
  className?: string;
}

function draftToTask(draft: TaskDraft, defaults: QuickAddDefaults): NewTask {
  return {
    ...draft,
    dueDate: draft.dueDate ?? defaults.dueDate ?? null,
    projectId: defaults.projectId ?? null,
  };
}

export function QuickAdd({
  defaults = {},
  autoFocus,
  onCreated,
  placeholder,
  className,
}: QuickAddProps) {
  const [text, setText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const addTask = useTaskStore((s) => s.addTask);
  const addTasks = useTaskStore((s) => s.addTasks);
  const selectTask = useUiStore((s) => s.selectTask);
  const aiEnabled = useAiEnabled();

  const parsed = useMemo(() => (text.trim() ? parseQuickAdd(text) : null), [text]);

  const finish = (count: number) => {
    setText('');
    onCreated?.(count);
    inputRef.current?.focus();
  };

  const submitLocal = () => {
    if (!parsed) return;
    const task = addTask({
      ...parsed,
      dueDate: parsed.dueDate ?? defaults.dueDate ?? null,
      projectId: defaults.projectId ?? null,
    });
    if (onCreated) {
      toast('Task added', {
        tone: 'success',
        action: { label: 'Open', onClick: () => selectTask(task.id) },
      });
    }
    finish(1);
  };

  const submitAi = async () => {
    const input = text.trim();
    if (!input || aiBusy) return;
    setAiBusy(true);
    try {
      const result = await callAi({
        action: 'parse',
        text: input,
        today: todayIso(),
        timeZone: userTimeZone(),
      });
      const created = addTasks(result.tasks.map((d) => draftToTask(d, defaults)));
      toast(created.length === 1 ? 'Task added by Nova' : `Nova added ${created.length} tasks`, {
        tone: 'success',
      });
      finish(created.length);
    } catch (error) {
      const message = error instanceof AiError ? error.message : 'Something went wrong.';
      toast(`${message} Added with the offline parser instead.`, { tone: 'error' });
      submitLocal();
    } finally {
      setAiBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitLocal();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void submitAi();
    } else if (e.key === 'Escape' && text) {
      e.preventDefault();
      e.stopPropagation();
      setText('');
    }
  };

  const chips = parsed
    ? [
        parsed.dueDate && (
          <Badge
            key="d"
            className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
          >
            {formatDueDate(parsed.dueDate)}
            {parsed.dueTime && ` · ${formatTime(parsed.dueTime)}`}
          </Badge>
        ),
        parsed.priority !== 'none' && (
          <Badge
            key="p"
            className={cn('bg-zinc-100 dark:bg-zinc-800', PRIORITY_STYLES[parsed.priority].text)}
          >
            {PRIORITY_LABEL[parsed.priority]} priority
          </Badge>
        ),
        parsed.estimateMinutes && <Badge key="e">~{formatMinutes(parsed.estimateMinutes)}</Badge>,
        parsed.recurrence && (
          <Badge
            key="r"
            className="bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
          >
            <Repeat aria-hidden />
            {RECURRENCE_LABEL[parsed.recurrence]}
          </Badge>
        ),
        ...parsed.tags.map((t) => (
          <Badge
            key={`t-${t}`}
            className="bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300"
          >
            #{t}
          </Badge>
        )),
      ].filter(Boolean)
    : [];

  return (
    <form onSubmit={onSubmit} className={cn('group/qa', className)}>
      <div className="focus-within:border-accent-500 focus-within:ring-accent-500/10 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 shadow-xs transition focus-within:ring-4 dark:border-zinc-800 dark:bg-zinc-900">
        <Plus className="size-4 shrink-0 text-zinc-400" aria-hidden />
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          disabled={aiBusy}
          aria-label="New task"
          placeholder={placeholder ?? 'Add a task — try “Call Sam tomorrow 4pm #home !high”'}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-zinc-400 focus:outline-none"
        />
        {text.trim() && (
          <div className="flex items-center gap-1">
            {aiEnabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={aiBusy}
                icon={<Sparkles className="text-fuchsia-500" />}
                onClick={() => void submitAi()}
                title={`Let Nova parse this, can create several tasks (${modKey}+Enter)`}
                className="max-sm:px-2"
              >
                <span className="max-sm:sr-only">AI</span>
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              size="icon-sm"
              aria-label="Add task"
              disabled={aiBusy}
            >
              <CornerDownLeft />
            </Button>
          </div>
        )}
      </div>
      {chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1" aria-live="polite">
          <span className="text-xs text-zinc-500">Detected:</span>
          {chips}
        </div>
      )}
      {text.trim() && aiEnabled && (
        <p className="mt-1.5 hidden px-1 text-xs text-zinc-400 sm:block">
          <Kbd>Enter</Kbd> to add · <Kbd>{modKey}</Kbd>+<Kbd>Enter</Kbd> to let Nova split and
          enrich it
        </p>
      )}
    </form>
  );
}
