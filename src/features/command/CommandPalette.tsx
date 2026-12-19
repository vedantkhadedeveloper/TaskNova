import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Columns3,
  CornerDownLeft,
  FolderPlus,
  Inbox,
  Keyboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Timer,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Kbd } from '@/components/ui/misc';
import { cn } from '@/lib/cn';
import { searchTasks, sortTasks } from '@/features/tasks/selectors';
import { PROJECT_DOT } from '@/features/tasks/styles';
import { TaskMeta } from '@/features/tasks/components/TaskMeta';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';
import { parseQuickAdd } from '@/features/tasks/parse-quick-add';
import { sendChatMessage } from '@/features/ai/chat';

interface Command {
  id: string;
  group: 'Tasks' | 'Actions' | 'Go to' | 'Projects';
  label: string;
  icon: ReactNode;
  hint?: ReactNode;
  keywords?: string;
  run: () => void;
}

const MAX_TASK_RESULTS = 8;

export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      placement="top"
      title="Command palette"
      hideHeader
    >
      {open && <Palette onClose={() => setOpen(false)} />}
    </Dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const tasks = useTaskStore((s) => s.tasks);
  const projects = useTaskStore((s) => s.projects);
  const theme = useTaskStore((s) => s.settings.theme);

  const commands = useMemo<Command[]>(() => {
    const ui = useUiStore.getState();
    const go = (path: string) => () => {
      onClose();
      void navigate(path);
    };
    const q = query.trim();
    const isDark = document.documentElement.classList.contains('dark');

    const taskResults: Command[] = (q ? sortTasks(searchTasks(tasks, q)) : [])
      .slice(0, MAX_TASK_RESULTS)
      .map((task) => ({
        id: `task-${task.id}`,
        group: 'Tasks',
        label: task.title,
        icon: (
          <span
            className={cn(
              'size-3.5 rounded-full border-[1.5px]',
              task.status === 'done' ? 'border-accent-500 bg-accent-500' : 'border-zinc-400',
            )}
          />
        ),
        hint: <TaskMeta task={task} />,
        run: () => {
          onClose();
          ui.selectTask(task.id);
        },
      }));

    const actions: Command[] = [
      {
        id: 'new-task',
        group: 'Actions',
        label: q ? `Create task “${q}”` : 'New task',
        icon: <Plus />,
        hint: q ? undefined : <Kbd>N</Kbd>,
        keywords: 'add create',
        run: () => {
          if (q) {
            const task = useTaskStore.getState().addTask(parseQuickAdd(q));
            onClose();
            toast('Task added', {
              tone: 'success',
              action: { label: 'Open', onClick: () => ui.selectTask(task.id) },
            });
          } else ui.openQuickAdd();
        },
      },
      {
        id: 'ask-nova',
        group: 'Actions',
        label: q ? `Ask Nova “${q}”` : 'Ask Nova',
        icon: <Sparkles className="text-fuchsia-500" />,
        keywords: 'ai assistant chat help',
        run: () => {
          if (q) void sendChatMessage(q);
          go('/assistant')();
        },
      },
      {
        id: 'new-project',
        group: 'Actions',
        label: 'New project',
        icon: <FolderPlus />,
        keywords: 'create add',
        run: () => ui.setProjectDialog('new'),
      },
      {
        id: 'theme',
        group: 'Actions',
        label: isDark ? 'Switch to light theme' : 'Switch to dark theme',
        icon: isDark ? <Sun /> : <Moon />,
        keywords: `theme appearance dark light mode ${theme}`,
        run: () => {
          useTaskStore.getState().updateSettings({ theme: isDark ? 'light' : 'dark' });
          onClose();
        },
      },
      {
        id: 'shortcuts',
        group: 'Actions',
        label: 'Keyboard shortcuts',
        icon: <Keyboard />,
        hint: <Kbd>?</Kbd>,
        keywords: 'help keys hotkeys',
        run: () => ui.setShortcutsOpen(true),
      },
    ];

    const pages: Command[] = [
      { id: 'go-today', label: 'Today', icon: <Star />, path: '/today', key: 'T' },
      { id: 'go-inbox', label: 'Inbox', icon: <Inbox />, path: '/inbox', key: 'I' },
      { id: 'go-upcoming', label: 'Upcoming', icon: <CalendarDays />, path: '/upcoming', key: 'U' },
      {
        id: 'go-board',
        label: 'Board',
        icon: <Columns3 />,
        path: '/board',
        key: 'B',
        keywords: 'kanban',
      },
      {
        id: 'go-focus',
        label: 'Focus timer',
        icon: <Timer />,
        path: '/focus',
        key: 'F',
        keywords: 'pomodoro',
      },
      {
        id: 'go-insights',
        label: 'Insights',
        icon: <BarChart3 />,
        path: '/insights',
        key: 'N',
        keywords: 'stats',
      },
      {
        id: 'go-completed',
        label: 'Completed',
        icon: <CheckCircle2 />,
        path: '/completed',
        key: 'C',
      },
      {
        id: 'go-settings',
        label: 'Settings',
        icon: <Settings />,
        path: '/settings',
        key: 'S',
        keywords: 'export import backup',
      },
    ].map(({ path, key, ...rest }) => ({
      ...rest,
      group: 'Go to' as const,
      hint: (
        <span className="flex gap-0.5">
          <Kbd>G</Kbd>
          <Kbd>{key}</Kbd>
        </span>
      ),
      run: go(path),
    }));

    const projectCommands: Command[] = projects.map((p) => ({
      id: `project-${p.id}`,
      group: 'Projects',
      label: p.name,
      icon: <span className={cn('size-2.5 rounded-full', PROJECT_DOT[p.color])} />,
      run: go(`/projects/${p.id}`),
    }));

    const matches = (c: Command) => {
      if (!q) return true;
      const haystack = `${c.label} ${c.keywords ?? ''}`.toLowerCase();
      return q
        .toLowerCase()
        .split(/\s+/)
        .every((w) => haystack.includes(w));
    };

    // Typed text always offers "create" and "ask" even when nothing else matches.
    const alwaysShown = new Set(q ? ['new-task', 'ask-nova'] : []);
    return [
      ...taskResults,
      ...actions.filter((c) => alwaysShown.has(c.id) || matches(c)),
      ...pages.filter(matches),
      ...projectCommands.filter(matches),
    ];
  }, [query, tasks, projects, theme, navigate, onClose]);

  // Keep the highlighted row visible.
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % Math.max(commands.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i - 1 + commands.length) % Math.max(commands.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commands[active]?.run();
    }
  };

  let lastGroup: string | null = null;

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
        <Search className="size-4 text-zinc-400" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          placeholder="Search tasks or type a command…"
          aria-label="Search tasks or commands"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-list"
          aria-activedescendant={commands[active] ? `cmd-${commands[active].id}` : undefined}
          className="h-13 flex-1 bg-transparent text-sm placeholder:text-zinc-400 focus:outline-none"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div
        ref={listRef}
        id="command-list"
        role="listbox"
        className="max-h-[min(60vh,28rem)] overflow-y-auto p-2"
      >
        {commands.length === 0 && (
          <p className="px-3 py-8 text-center text-sm text-zinc-400">No results</p>
        )}
        {commands.map((c, i) => {
          const header = c.group !== lastGroup ? c.group : null;
          lastGroup = c.group;
          return (
            <div key={c.id}>
              {header && (
                <div className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  {header}
                </div>
              )}
              <div
                id={`cmd-${c.id}`}
                role="option"
                aria-selected={i === active}
                data-active={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => c.run()}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0',
                  i === active ? 'bg-zinc-100 dark:bg-zinc-800' : '',
                )}
              >
                <span className="flex w-4 justify-center text-zinc-500">{c.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate">{c.label}</div>
                  {c.group === 'Tasks' && c.hint}
                </div>
                {c.group !== 'Tasks' && c.hint}
                {i === active && <CornerDownLeft className="text-zinc-400" aria-hidden />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
