import { useMemo, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Columns3,
  Hash,
  Inbox,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Timer,
} from 'lucide-react';
import { Kbd } from '@/components/ui/misc';
import { modKey } from '@/hooks/useHotkeys';
import { useToday } from '@/hooks/useToday';
import { cn } from '@/lib/cn';
import { allTags, isActive, selectInbox, selectToday } from '@/features/tasks/selectors';
import { PROJECT_DOT } from '@/features/tasks/styles';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';
import { useFocusClock } from '@/features/focus/useFocusClock';
import { formatClock, useFocusStore } from '@/features/focus/focus-store';

export function Logo() {
  return (
    <div className="flex items-center gap-2 font-semibold tracking-tight">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span>TaskNova</span>
    </div>
  );
}

export function Sidebar() {
  const today = useToday();
  const tasks = useTaskStore((s) => s.tasks);
  const projects = useTaskStore((s) => s.projects);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const setProjectDialog = useUiStore((s) => s.setProjectDialog);

  const counts = useMemo(() => {
    const t = selectToday(tasks, today);
    const perProject = new Map<string, number>();
    for (const task of tasks) {
      if (isActive(task) && task.projectId) {
        perProject.set(task.projectId, (perProject.get(task.projectId) ?? 0) + 1);
      }
    }
    return {
      today: t.today.length + t.overdue.length,
      overdue: t.overdue.length,
      inbox: selectInbox(tasks).length,
      perProject,
      tags: allTags(tasks).slice(0, 8),
    };
  }, [tasks, today]);

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1 overflow-y-auto p-3">
      <div className="flex h-10 items-center px-2">
        <Logo />
      </div>

      <div className="mt-2 mb-3 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => openQuickAdd()}
          className="bg-accent-600 hover:bg-accent-700 dark:bg-accent-500 dark:hover:bg-accent-400 flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-white shadow-sm transition"
        >
          <Plus className="size-4" aria-hidden />
          Add task
          <Kbd className="ml-auto border-white/20 bg-white/10 text-white/80">N</Kbd>
        </button>
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-zinc-500 transition hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100"
        >
          <Search className="size-4" aria-hidden />
          Search
          <span className="ml-auto flex gap-0.5">
            <Kbd>{modKey}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <NavItem
        to="/today"
        icon={<Star />}
        label="Today"
        count={counts.today}
        alert={counts.overdue > 0}
      />
      <NavItem to="/inbox" icon={<Inbox />} label="Inbox" count={counts.inbox} />
      <NavItem to="/upcoming" icon={<CalendarDays />} label="Upcoming" />
      <NavItem to="/board" icon={<Columns3 />} label="Board" />
      <NavItem to="/focus" icon={<Timer />} label="Focus" badge={<FocusBadge />} />
      <NavItem to="/insights" icon={<BarChart3 />} label="Insights" />
      <NavItem
        to="/assistant"
        icon={<Sparkles className="text-fuchsia-500" />}
        label="Ask Nova"
        badge={
          <span className="from-accent-500 rounded bg-gradient-to-r to-fuchsia-500 px-1.5 py-px text-[10px] font-semibold text-white">
            AI
          </span>
        }
      />

      <SidebarSection
        title="Projects"
        action={
          <button
            type="button"
            aria-label="New project"
            onClick={() => setProjectDialog('new')}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <Plus className="size-3.5" />
          </button>
        }
      >
        {projects.length === 0 && (
          <button
            type="button"
            onClick={() => setProjectDialog('new')}
            className="w-full rounded-lg px-3 py-1.5 text-left text-sm text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-600 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-300"
          >
            Create your first project
          </button>
        )}
        {projects.map((p) => (
          <div key={p.id} className="group/proj relative">
            <NavItem
              to={`/projects/${p.id}`}
              icon={<span className={cn('m-1 size-2 rounded-full', PROJECT_DOT[p.color])} />}
              label={p.name}
              count={counts.perProject.get(p.id)}
            />
            <button
              type="button"
              aria-label={`Edit project ${p.name}`}
              onClick={() => setProjectDialog({ id: p.id })}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md bg-zinc-200/90 p-1 text-zinc-500 opacity-0 group-hover/proj:opacity-100 hover:text-zinc-900 focus-visible:opacity-100 dark:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
          </div>
        ))}
      </SidebarSection>

      {counts.tags.length > 0 && (
        <SidebarSection title="Tags">
          {counts.tags.map((tag) => (
            <NavItem
              key={tag}
              to={`/tags/${encodeURIComponent(tag)}`}
              icon={<Hash />}
              label={tag}
            />
          ))}
        </SidebarSection>
      )}

      <div className="mt-auto flex flex-col gap-1 pt-4">
        <NavItem to="/completed" icon={<CheckCircle2 />} label="Completed" />
        <NavItem to="/settings" icon={<Settings />} label="Settings" />
      </div>
    </nav>
  );
}

function SidebarSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mt-5">
      <div className="mb-1 flex items-center px-3">
        <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          {title}
        </h2>
        <div className="ml-auto">{action}</div>
      </div>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

function NavItem({
  to,
  icon,
  label,
  count,
  alert,
  badge,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  count?: number;
  alert?: boolean;
  badge?: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex h-8 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
          isActive
            ? 'bg-white font-medium text-zinc-900 shadow-xs ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700/60'
            : 'text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'flex',
              isActive ? 'text-accent-600 dark:text-accent-400' : 'text-zinc-400',
            )}
          >
            {icon}
          </span>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {badge}
          {count !== undefined && count > 0 && (
            <span
              className={cn(
                'text-xs tabular-nums',
                alert ? 'font-semibold text-red-500' : 'text-zinc-400',
              )}
            >
              {count}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

/** Live countdown next to "Focus" while a session runs or is paused. */
function FocusBadge() {
  const status = useFocusStore((s) => s.status);
  const phase = useFocusStore((s) => s.phase);
  const ms = useFocusClock();
  if (status === 'idle') return null;
  return (
    <span
      className={cn(
        'rounded px-1.5 py-px text-[11px] font-medium tabular-nums',
        phase === 'focus'
          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        status === 'paused' && 'opacity-60',
      )}
    >
      {formatClock(ms)}
    </span>
  );
}
