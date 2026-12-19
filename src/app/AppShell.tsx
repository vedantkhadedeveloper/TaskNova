import { Suspense, useEffect } from 'react';
import { Outlet, useLocation, useNavigate, useNavigation } from 'react-router';
import { Menu, Plus } from 'lucide-react';
import { Toaster } from '@/components/Toaster';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Spinner } from '@/components/ui/Spinner';
import { FocusTicker } from '@/features/focus/FocusTicker';
import { CommandPalette } from '@/features/command/CommandPalette';
import { ShortcutsDialog } from '@/features/command/ShortcutsDialog';
import { ProjectDialog } from '@/features/projects/ProjectDialog';
import { QuickAddDialog } from '@/features/tasks/components/QuickAddDialog';
import { TaskDetail } from '@/features/tasks/components/TaskDetail';
import { useLoadAiStatus } from '@/hooks/useAiStatus';
import { useDueReminders } from '@/features/reminders/useDueReminders';
import { useListNavigation } from '@/features/tasks/useListNavigation';
import { useHotkeys } from '@/hooks/useHotkeys';
import { useApplyTheme } from '@/hooks/useTheme';
import { useUiStore } from '@/stores/ui-store';
import { GO_SHORTCUTS } from './shortcuts';
import { Logo, Sidebar } from './Sidebar';

export function AppShell() {
  useApplyTheme();
  useLoadAiStatus();
  useDueReminders();
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const ui = useUiStore.getState();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    useUiStore.getState().setMobileNavOpen(false);
  }, [location.pathname]);

  const listNavigation = useListNavigation();

  useHotkeys({
    ...listNavigation,
    n: () => ui.openQuickAdd(),
    q: () => ui.openQuickAdd(),
    'mod+k': () => ui.setCommandOpen(!useUiStore.getState().commandOpen),
    '/': () => ui.setCommandOpen(true),
    '?': () => ui.setShortcutsOpen(true),
    ...Object.fromEntries(
      Object.entries(GO_SHORTCUTS).map(([key, { path }]) => [`g ${key}`, () => navigate(path)]),
    ),
  });

  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:fixed focus:top-3 focus:left-3 dark:bg-zinc-900"
      >
        Skip to content
      </a>

      <aside className="hidden w-64 shrink-0 border-r border-zinc-200/80 bg-zinc-100/50 lg:block dark:border-zinc-800/80 dark:bg-zinc-900/40">
        <Sidebar />
      </aside>

      <Dialog
        open={mobileNavOpen}
        onClose={() => ui.setMobileNavOpen(false)}
        placement="left"
        title="Navigation"
        hideHeader
      >
        <Sidebar />
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200/80 px-3 lg:hidden dark:border-zinc-800/80">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            onClick={() => ui.setMobileNavOpen(true)}
          >
            <Menu />
          </Button>
          <Logo />
          <div className="ml-auto" />
          <Button
            variant="primary"
            size="icon"
            aria-label="Add task"
            onClick={() => ui.openQuickAdd()}
          >
            <Plus />
          </Button>
        </header>

        <main id="main" className="relative min-h-0 flex-1 overflow-y-auto" tabIndex={-1}>
          {navigation.state === 'loading' && (
            <div className="bg-accent-500 absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse" />
          )}
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <CommandPalette />
      <QuickAddDialog />
      <TaskDetail />
      <ProjectDialog />
      <ShortcutsDialog />
      <FocusTicker />
      <Toaster />
    </div>
  );
}

function PageSpinner() {
  return (
    <div className="flex h-full items-center justify-center text-zinc-400">
      <Spinner label="Loading" className="size-5" />
    </div>
  );
}
