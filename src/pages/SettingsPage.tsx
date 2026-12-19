import { useRef, useState, type ReactNode } from 'react';
import { Download, Monitor, Moon, Settings, Sparkles, Sun, Trash2, Upload } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { Card } from '@/components/ui/misc';
import { cn } from '@/lib/cn';
import { toIsoDate } from '@/lib/dates';
import { AiNotice } from '@/features/ai/AiNotice';
import {
  useTaskStore,
  type Settings as SettingsShape,
  type ThemePreference,
} from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';

const THEMES: Array<{ value: ThemePreference; label: string; icon: ReactNode }> = [
  { value: 'light', label: 'Light', icon: <Sun /> },
  { value: 'dark', label: 'Dark', icon: <Moon /> },
  { value: 'system', label: 'System', icon: <Monitor /> },
];

export default function SettingsPage() {
  const settings = useTaskStore((s) => s.settings);
  const updateSettings = useTaskStore((s) => s.updateSettings);
  const aiStatus = useUiStore((s) => s.aiStatus);

  return (
    <Page title="Settings" icon={<Settings className="text-zinc-500" />}>
      <div className="flex flex-col gap-4">
        <Section title="Appearance">
          <Row label="Theme">
            <div
              role="radiogroup"
              aria-label="Theme"
              className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800"
            >
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === t.value}
                  onClick={() => updateSettings({ theme: t.value })}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition [&_svg]:size-3.5',
                    settings.theme === t.value
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100',
                  )}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </Row>
        </Section>

        <Section title="Goals & focus">
          <NumberRow
            label="Daily goal"
            hint="Tasks you aim to finish each day."
            unit="tasks"
            field="dailyGoal"
            min={1}
            max={100}
          />
          <NumberRow label="Focus session" unit="min" field="focusMinutes" min={1} max={180} />
          <NumberRow label="Short break" unit="min" field="shortBreakMinutes" min={1} max={60} />
          <NumberRow
            label="Long break"
            hint="Every 4th break."
            unit="min"
            field="longBreakMinutes"
            min={1}
            max={120}
          />
        </Section>

        <RemindersSection />

        <Section
          title={
            <span className="flex items-center gap-2">
              <Sparkles className="size-4 text-fuchsia-500" aria-hidden /> AI
            </span>
          }
        >
          <Row label="Status">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                aiStatus?.enabled
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  aiStatus?.enabled ? 'bg-emerald-500' : 'bg-zinc-400',
                )}
              />
              {aiStatus === null
                ? 'Checking…'
                : aiStatus.enabled
                  ? `Connected · ${aiStatus.model}`
                  : 'Not configured'}
            </span>
          </Row>
          {aiStatus && !aiStatus.enabled && (
            <div className="px-5 pb-4">
              <AiNotice />
            </div>
          )}
          <p className="px-5 pb-4 text-xs text-zinc-500">
            AI requests go through this app&apos;s server; your API key never reaches the browser.
            Only the task details needed for a request are sent (titles, dates, priorities, tags;
            never notes unless you break down a task).
          </p>
        </Section>

        <DataSection />
      </div>
    </Page>
  );
}

function RemindersSection() {
  const enabled = useTaskStore((s) => s.settings.reminders);
  const updateSettings = useTaskStore((s) => s.updateSettings);
  const supported = typeof Notification !== 'undefined';
  const [permission, setPermission] = useState(supported ? Notification.permission : 'denied');

  const requestPermission = async () => {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      new Notification('TaskNova', { body: 'Notifications are on.', icon: '/favicon.svg' });
    }
  };

  return (
    <Section title="Reminders">
      <Row
        label="Remind me when tasks are due"
        hint="For tasks with a due time, while TaskNova is open."
      >
        <Switch
          checked={enabled}
          onChange={(reminders) => updateSettings({ reminders })}
          label="Due-time reminders"
        />
      </Row>
      {supported && (
        <Row
          label="System notifications"
          hint={
            permission === 'denied'
              ? 'Blocked in your browser settings.'
              : 'Show reminders and timer alerts even when the tab is in the background.'
          }
        >
          {permission === 'granted' ? (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Allowed
            </span>
          ) : (
            <Button
              size="sm"
              disabled={permission === 'denied'}
              onClick={() => void requestPermission()}
            >
              Allow notifications
            </Button>
          )}
        </Row>
      )}
    </Section>
  );
}

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <h2 className="border-b border-zinc-100 px-5 py-3 text-sm font-semibold dark:border-zinc-800">
        {title}
      </h2>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">{children}</div>
    </Card>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="text-sm">{label}</div>
        {hint && <div className="text-xs text-zinc-500">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

type NumericField = {
  [K in keyof SettingsShape]: SettingsShape[K] extends number ? K : never;
}[keyof SettingsShape];

function NumberRow({
  label,
  hint,
  unit,
  field,
  min,
  max,
}: {
  label: string;
  hint?: string;
  unit: string;
  field: NumericField;
  min: number;
  max: number;
}) {
  const value = useTaskStore((s) => s.settings[field]);
  const updateSettings = useTaskStore((s) => s.updateSettings);
  const [draft, setDraft] = useState(String(value));
  const id = `setting-${field}`;

  const commit = () => {
    const n = Math.round(Number(draft));
    if (!Number.isFinite(n) || draft.trim() === '') return setDraft(String(value));
    const clamped = Math.min(max, Math.max(min, n));
    setDraft(String(clamped));
    if (clamped !== value) updateSettings({ [field]: clamped });
  };

  return (
    <Row label={label} hint={hint}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className="focus:border-accent-500 focus:ring-accent-500/20 h-8 w-20 rounded-lg border border-zinc-200 bg-white px-2 text-right text-sm tabular-nums focus:ring-2 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
        />
        <span className="w-10 text-xs text-zinc-500">{unit}</span>
      </div>
    </Row>
  );
}

function DataSection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const taskCount = useTaskStore((s) => s.tasks.length);
  const projectCount = useTaskStore((s) => s.projects.length);

  const exportBackup = () => {
    const data = useTaskStore.getState().exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tasknova-backup-${toIsoDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded', { tone: 'success' });
  };

  const importBackup = async (file: File) => {
    try {
      const raw: unknown = JSON.parse(await file.text());
      const before = useTaskStore.getState().exportData();
      const result = useTaskStore.getState().importData(raw);
      if (result.ok) {
        toast('Backup restored', {
          tone: 'success',
          action: { label: 'Undo', onClick: () => useTaskStore.getState().importData(before) },
          duration: 8000,
        });
      } else {
        toast(result.error, { tone: 'error' });
      }
    } catch {
      toast('That file is not valid JSON.', { tone: 'error' });
    }
  };

  const reset = () => {
    const before = useTaskStore.getState().exportData();
    useTaskStore.getState().resetAll();
    useUiStore.getState().setDayPlan(null);
    setConfirmReset(false);
    toast('All data deleted', {
      action: { label: 'Undo', onClick: () => useTaskStore.getState().importData(before) },
      duration: 10_000,
    });
  };

  return (
    <Section title="Your data">
      <Row
        label="Stored on this device"
        hint={`${taskCount} tasks and ${projectCount} projects, saved in this browser. Export a backup to move them.`}
      >
        <div className="flex gap-2">
          <Button size="sm" icon={<Download />} onClick={exportBackup}>
            Export
          </Button>
          <Button size="sm" icon={<Upload />} onClick={() => fileRef.current?.click()}>
            Import
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-hidden
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importBackup(file);
              e.target.value = '';
            }}
          />
        </div>
      </Row>
      <Row
        label="Delete everything"
        hint="Removes all tasks, projects, focus history and settings from this device."
      >
        {confirmReset ? (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" icon={<Trash2 />} onClick={reset}>
              Yes, delete all
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="text-red-600 dark:text-red-400"
            onClick={() => setConfirmReset(true)}
          >
            Delete all data
          </Button>
        )}
      </Row>
    </Section>
  );
}
