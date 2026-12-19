import { useId, useState } from 'react';
import { cn } from '@/lib/cn';

export interface BarDatum {
  key: string;
  /** Short axis label (e.g. "Mo"). */
  label: string;
  /** Full label for tooltips and the table (e.g. "Monday, Dec 14"). */
  fullLabel: string;
  value: number;
}

/**
 * Single-series bar chart. One hue (no legend needed), thin bars with rounded
 * tops on a shared baseline, a hover/focus tooltip per bar, and a visually
 * hidden table so the data is not conveyed by graphics alone.
 */
export function BarChart({
  data,
  caption,
  formatValue = String,
  height = 160,
  highlightKey,
}: {
  data: BarDatum[];
  caption: string;
  formatValue?: (v: number) => string;
  height?: number;
  /** Bar drawn in the stronger step (e.g. today). */
  highlightKey?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const max = Math.max(1, ...data.map((d) => d.value));
  // A few round gridlines: 0, half, max.
  const ticks = [0, Math.round(max / 2), max].filter((v, i, a) => a.indexOf(v) === i);
  const active = hover !== null ? data[hover] : undefined;

  return (
    <figure className="relative" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="sr-only">
        {caption}
      </figcaption>
      <div className="flex gap-2">
        {/* Y axis labels */}
        <div
          className="relative w-6 shrink-0 text-right text-[10px] text-zinc-400 tabular-nums"
          style={{ height }}
          aria-hidden
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(1 - t / max) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* Recessive gridlines */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0"
            style={{ height }}
            aria-hidden
          >
            {ticks.map((t) => (
              <div
                key={t}
                className={cn(
                  'absolute inset-x-0 border-t',
                  t === 0
                    ? 'border-zinc-300 dark:border-zinc-700'
                    : 'border-dashed border-zinc-100 dark:border-zinc-800',
                )}
                style={{ top: `${(1 - t / max) * 100}%` }}
              />
            ))}
          </div>
          <div
            className="relative flex items-end"
            style={{ height }}
            aria-hidden
            onMouseLeave={() => setHover(null)}
          >
            {data.map((d, i) => (
              <div
                key={d.key}
                className="group flex h-full flex-1 cursor-default items-end justify-center px-[1px]"
                onMouseEnter={() => setHover(i)}
              >
                <div
                  className={cn(
                    'w-full max-w-6 rounded-t-[4px] transition-colors',
                    d.key === highlightKey
                      ? 'bg-accent-600 dark:bg-accent-400'
                      : 'bg-accent-400 dark:bg-accent-600',
                    hover === i && 'bg-accent-700 dark:bg-accent-300',
                  )}
                  style={{ height: d.value ? `${Math.max(2, (d.value / max) * 100)}%` : 0 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex text-[10px] text-zinc-400" aria-hidden>
            {data.map((d, i) => (
              <span
                key={d.key}
                className={cn('flex-1 text-center', data.length > 16 && i % 2 === 1 && 'invisible')}
              >
                {d.label}
              </span>
            ))}
          </div>
          {data.every((d) => d.value === 0) && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center text-xs text-zinc-400"
              style={{ height }}
            >
              No activity in this period yet
            </div>
          )}
          {active && hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg dark:bg-zinc-700"
              style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
            >
              <div className="text-zinc-300">{active.fullLabel}</div>
              <div className="font-semibold tabular-nums">{formatValue(active.value)}</div>
            </div>
          )}
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.fullLabel}</th>
              <td>{formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
