import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  /** "center" for modals, "top" for palettes, "right"/"left" for side sheets. */
  placement?: 'center' | 'top' | 'right' | 'left';
  className?: string;
  hideClose?: boolean;
  /** Keeps `title` as the accessible name but renders no visible header. */
  hideHeader?: boolean;
}

/**
 * Built on the native <dialog> element: focus trapping, Escape to close,
 * inert background and top-layer stacking come from the browser.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  placement = 'center',
  className,
  hideClose,
  hideHeader,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  /**
   * Fields inside save on blur. Closing unmounts them before a blur would fire,
   * so blur the focused field first and its pending edit is committed.
   */
  const close = () => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && ref.current?.contains(active)) active.blur();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A click on the backdrop targets the dialog element itself.
        if (e.target === e.currentTarget) close();
      }}
      className={cn(
        'backdrop:animate-fade-in bg-transparent p-0 text-zinc-900 dark:text-zinc-100',
        placement === 'right'
          ? 'm-0 ml-auto h-dvh max-h-none w-full max-w-xl'
          : placement === 'left'
            ? 'm-0 mr-auto h-dvh max-h-none w-72 max-w-[85vw]'
            : placement === 'top'
              ? 'mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl'
              : 'm-auto w-[calc(100%-2rem)] max-w-lg',
      )}
    >
      {open && (
        <div
          className={cn(
            'relative flex flex-col bg-white shadow-2xl ring-1 ring-zinc-900/5 dark:bg-zinc-900 dark:ring-white/10',
            placement === 'right'
              ? 'animate-slide-in-right h-full'
              : placement === 'left'
                ? 'animate-slide-in-left h-full'
                : 'animate-slide-up rounded-2xl',
            className,
          )}
        >
          {!hideHeader && (title || !hideClose) && (
            <div
              className={cn(
                'flex items-start gap-4',
                title ? 'px-5 pt-5' : 'absolute top-3 right-3 z-10',
              )}
            >
              {title && (
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold">{title}</h2>
                  {description && (
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
                  )}
                </div>
              )}
              {!hideClose && (
                <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Close">
                  <X />
                </Button>
              )}
            </div>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
