/** Static class maps (kept as full strings so Tailwind can see them). */
import type { Priority, ProjectColor } from './types';

export const PRIORITY_STYLES: Record<Priority, { text: string; ring: string; fill: string }> = {
  high: { text: 'text-red-600 dark:text-red-400', ring: 'border-red-500', fill: 'bg-red-500' },
  medium: {
    text: 'text-amber-600 dark:text-amber-400',
    ring: 'border-amber-500',
    fill: 'bg-amber-500',
  },
  low: { text: 'text-sky-600 dark:text-sky-400', ring: 'border-sky-500', fill: 'bg-sky-500' },
  none: {
    text: 'text-zinc-400',
    ring: 'border-zinc-300 dark:border-zinc-600',
    fill: 'bg-zinc-400',
  },
};

export const PROJECT_DOT: Record<ProjectColor, string> = {
  indigo: 'bg-indigo-500',
  sky: 'bg-sky-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500',
  slate: 'bg-slate-500',
};
