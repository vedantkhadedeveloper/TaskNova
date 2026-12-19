import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { prefetchLazyPages, router } from '@/app/router';
import { syncAcrossTabs } from '@/stores/task-store';
import './index.css';

syncAcrossTabs();

// Offline support in production builds only; in dev a service worker would cache stale modules.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(prefetchLazyPages)
      .catch((error: unknown) => console.warn('Service worker registration failed', error));
  });
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
