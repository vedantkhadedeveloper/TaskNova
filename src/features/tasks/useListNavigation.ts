import { useTaskActions } from './useTaskActions';

/** Task rows rendered by TaskRow expose their id and an "open" button. */
const ROW_BUTTON = '[data-task-id] button.task-open';

function focusedTaskId(): string | null {
  const row = document.activeElement?.closest<HTMLElement>('[data-task-id]');
  return row?.dataset.taskId ?? null;
}

function moveFocus(step: 1 | -1) {
  const scope = document.querySelector('dialog[open]') ?? document.getElementById('main');
  const buttons = [...(scope?.querySelectorAll<HTMLButtonElement>(ROW_BUTTON) ?? [])];
  if (buttons.length === 0) return;
  const current = buttons.findIndex((b) => b === document.activeElement);
  const next = current === -1 ? (step === 1 ? 0 : buttons.length - 1) : current + step;
  buttons[Math.max(0, Math.min(buttons.length - 1, next))]?.focus();
}

/** Hotkey handlers for moving through and acting on task lists from the keyboard. */
export function useListNavigation() {
  const { toggle, remove } = useTaskActions();

  /** Acts on the focused row; declines the key (no preventDefault) when no row has focus. */
  const withFocused = (fn: (id: string) => void) => () => {
    const id = focusedTaskId();
    if (!id) return false;
    fn(id);
  };

  return {
    j: () => moveFocus(1),
    k: () => moveFocus(-1),
    arrowdown: withFocused(() => moveFocus(1)),
    arrowup: withFocused(() => moveFocus(-1)),
    x: withFocused(toggle),
    delete: withFocused((id) => {
      // Keep the keyboard user in the list after the row disappears.
      moveFocus(1);
      remove(id);
    }),
  };
}
