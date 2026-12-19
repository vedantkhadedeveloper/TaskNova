import { KeyRound } from 'lucide-react';

/** Explains how to turn AI on when the server has no key configured. */
export function AiNotice({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        AI is off. Set <code className="font-mono">GEMINI_API_KEY</code> on the server to enable it.
      </p>
    );
  }
  return (
    <div className="flex gap-3 rounded-xl border border-dashed border-zinc-300 p-4 text-sm dark:border-zinc-700">
      <KeyRound className="mt-0.5 size-4 shrink-0 text-zinc-400" aria-hidden />
      <div className="text-zinc-600 dark:text-zinc-400">
        <p className="font-medium text-zinc-900 dark:text-zinc-100">AI features are turned off</p>
        <p className="mt-1">
          Add a{' '}
          <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">
            GEMINI_API_KEY
          </code>{' '}
          to{' '}
          <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">.env</code>{' '}
          (local) or your Vercel project settings, then reload. Everything else works without it.
        </p>
      </div>
    </div>
  );
}
