import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { AppShell } from './AppShell';
import { RouteError } from './RouteError';
import { TodayPage } from '@/pages/TodayPage';
import { InboxPage } from '@/pages/InboxPage';
import { UpcomingPage } from '@/pages/UpcomingPage';
import { ProjectPage } from '@/pages/ProjectPage';
import { TagPage } from '@/pages/TagPage';
import { CompletedPage } from '@/pages/CompletedPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const lazyPages = {
  board: () => import('@/pages/BoardPage'),
  focus: () => import('@/pages/FocusPage'),
  insights: () => import('@/pages/InsightsPage'),
  assistant: () => import('@/pages/AssistantPage'),
  settings: () => import('@/pages/SettingsPage'),
};

/**
 * Loads the lazy pages in the background once the app is idle, so later
 * navigation is instant and the service worker can cache them for offline use.
 */
export function prefetchLazyPages() {
  const run = () => Object.values(lazyPages).forEach((load) => void load().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 5000 });
  else setTimeout(run, 2000);
}

/** Lazily loaded pages keep the first load small; list views ship in the main bundle. */
const lazyPage =
  (load: () => Promise<{ default: React.ComponentType }>): RouteObject['lazy'] =>
  async () => ({ Component: (await load()).default });

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    ErrorBoundary: RouteError,
    children: [
      {
        // Page errors render inside the shell, so navigation stays usable.
        ErrorBoundary: RouteError,
        children: [
          { index: true, element: <Navigate to="/today" replace /> },
          { path: 'today', Component: TodayPage },
          { path: 'inbox', Component: InboxPage },
          { path: 'upcoming', Component: UpcomingPage },
          { path: 'projects/:projectId', Component: ProjectPage },
          { path: 'tags/:tag', Component: TagPage },
          { path: 'completed', Component: CompletedPage },
          { path: 'board', lazy: lazyPage(lazyPages.board) },
          { path: 'focus', lazy: lazyPage(lazyPages.focus) },
          { path: 'insights', lazy: lazyPage(lazyPages.insights) },
          { path: 'assistant', lazy: lazyPage(lazyPages.assistant) },
          { path: 'settings', lazy: lazyPage(lazyPages.settings) },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
