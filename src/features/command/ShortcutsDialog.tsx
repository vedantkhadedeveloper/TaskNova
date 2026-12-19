import { Dialog } from '@/components/ui/Dialog';
import { Kbd } from '@/components/ui/misc';
import { modKey } from '@/hooks/useHotkeys';
import { GO_SHORTCUTS } from '@/app/shortcuts';
import { useUiStore } from '@/stores/ui-store';

const GENERAL: Array<[string[], string]> = [
  [['N'], 'Add a task'],
  [[modKey, 'K'], 'Command palette & search'],
  [['/'], 'Search'],
  [['?'], 'Show keyboard shortcuts'],
  [[modKey, 'Enter'], 'Add with AI (in quick add)'],
  [['Esc'], 'Close dialog or panel'],
];

const LISTS: Array<[string[], string]> = [
  [['J'], 'Next task'],
  [['K'], 'Previous task'],
  [['Enter'], 'Open task'],
  [['X'], 'Complete task'],
  [['Del'], 'Delete task'],
];

export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen);
  const setOpen = useUiStore((s) => s.setShortcutsOpen);

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts">
      <div className="grid gap-6 p-5 sm:grid-cols-2">
        <div className="space-y-6">
          <ShortcutList title="General" items={GENERAL} />
          <ShortcutList title="Task lists" items={LISTS} />
        </div>
        <ShortcutList
          title="Go to"
          items={Object.entries(GO_SHORTCUTS).map(([key, { label }]) => [
            ['G', key.toUpperCase()],
            label,
          ])}
        />
      </div>
    </Dialog>
  );
}

function ShortcutList({ title, items }: { title: string; items: Array<[string[], string]> }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">{title}</h3>
      <ul className="space-y-2">
        {items.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between gap-4 text-sm">
            <span className="text-zinc-600 dark:text-zinc-300">{label}</span>
            <span className="flex gap-1">
              {keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
