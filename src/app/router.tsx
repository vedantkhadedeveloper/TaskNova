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

/** Lazily loaded pages keep the first load small; list views ship in the main bundle. */
const lazyPage = (load: () => Promise<{ default: React.ComponentType }>): RouteObject['lazy'] =>
  async () => ({ Component: (await load()).default });

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    ErrorBoundary: RouteError,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', Component: TodayPage },
      { path: 'inbox', Component: InboxPage },
      { path: 'upcoming', Component: UpcomingPage },
      { path: 'projects/:projectId', Component: ProjectPage },
      { path: 'tags/:tag', Component: TagPage },
      { path: 'completed', Component: CompletedPage },
      { path: 'board', lazy: lazyPage(() => import('@/pages/BoardPage')) },
      { path: 'focus', lazy: lazyPage(() => import('@/pages/FocusPage')) },
      { path: 'insights', lazy: lazyPage(() => import('@/pages/InsightsPage')) },
      { path: 'assistant', lazy: lazyPage(() => import('@/pages/AssistantPage')) },
      { path: 'settings', lazy: lazyPage(() => import('@/pages/SettingsPage')) },
      { path: '*', Component: NotFoundPage },
    ],
  },
];

export const router = createBrowserRouter(routes);
