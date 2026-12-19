import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { PRIORITY_STYLES } from '../styles';
import type { Priority } from '../types';

export function TaskCheckbox({
  checked,
  priority,
  onToggle,
  label,
  size = 'md',
}: {
  checked: boolean;
  priority: Priority;
  onToggle: () => void;
  label: string;
  size?: 'sm' | 'md';
}) {
  const styles = PRIORITY_STYLES[priority];
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        'group/check flex shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all',
        size === 'md' ? 'size-[18px]' : 'size-4',
        checked
          ? 'animate-pop border-accent-500 bg-accent-500 text-white'
          : cn(styles.ring, 'hover:bg-zinc-100 dark:hover:bg-zinc-800'),
      )}
    >
      <Check
        strokeWidth={3}
        className={cn(
          size === 'md' ? 'size-3' : 'size-2.5',
          checked ? 'opacity-100' : 'opacity-0 group-hover/check:opacity-40',
        )}
      />
    </button>
  );
}
