import { Dialog } from '@/components/ui/Dialog';
import { Kbd } from '@/components/ui/misc';
import { useUiStore } from '@/stores/ui-store';
import { QuickAdd } from './QuickAdd';

/** Global "add task" dialog, opened with N or the + buttons. */
export function QuickAddDialog() {
  const { open, defaults } = useUiStore((s) => s.quickAdd);
  const close = useUiStore((s) => s.closeQuickAdd);

  return (
    <Dialog open={open} onClose={close} placement="top" title="Add task" hideHeader>
      <div className="p-3">
        <QuickAdd defaults={defaults} autoFocus onCreated={close} />
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-zinc-400">
          <span>
            <Kbd>tomorrow 5pm</Kbd> date &amp; time
          </span>
          <span>
            <Kbd>#tag</Kbd> tags
          </span>
          <span>
            <Kbd>!high</Kbd> priority
          </span>
          <span>
            <Kbd>~30m</Kbd> estimate
          </span>
          <span>
            <Kbd>every mon</Kbd> repeat
          </span>
        </div>
      </div>
    </Dialog>
  );
}
