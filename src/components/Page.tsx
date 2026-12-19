import type { ReactNode } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

/** Standard page frame: a centred column with a heading row. */
export function Page({
  title,
  subtitle,
  icon,
  actions,
  children,
  wide,
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Use the full width (board, insights) instead of a reading column. */
  wide?: boolean;
}) {
  useDocumentTitle(title);
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 pt-6 pb-24 sm:px-6 lg:pt-10',
        wide ? 'max-w-6xl' : 'max-w-3xl',
      )}
    >
      <header className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight [&_svg]:size-6">
            {icon}
            <span className="truncate">{title}</span>
          </h1>
          {subtitle && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
