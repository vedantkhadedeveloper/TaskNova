import { isRouteErrorResponse, useRouteError } from 'react-router';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** Last line of defence: shown when a page throws while rendering or loading. */
export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error';

  // A new deploy can remove the old lazily loaded chunks; a reload fetches the new ones.
  const staleChunk = /dynamically imported module|Importing a module script failed/i.test(message);

  return (
    <div role="alert" className="flex min-h-full items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400">
          <AlertTriangle className="size-6" aria-hidden />
        </div>
        <h1 className="text-lg font-semibold">
          {staleChunk ? 'TaskNova was updated' : 'Something went wrong'}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {staleChunk
            ? 'Reload to get the latest version. Your tasks are safe.'
            : 'Your tasks are saved on this device and were not affected. Reloading usually fixes this.'}
        </p>
        {!staleChunk && (
          <pre className="mt-4 overflow-auto rounded-lg bg-zinc-100 p-3 text-left text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            {message}
          </pre>
        )}
        <Button
          variant="primary"
          className="mt-6"
          icon={<RotateCcw />}
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </div>
    </div>
  );
}
