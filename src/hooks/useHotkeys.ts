import { useEffect, useRef } from 'react';

/** Return `false` from a handler to decline the key and keep the browser's default action. */
export type HotkeyMap = Record<string, (event: KeyboardEvent) => boolean | void>;

function run(handler: HotkeyMap[string], event: KeyboardEvent) {
  if (handler(event) !== false) event.preventDefault();
}

/** True when typing in a field, where single-key shortcuts must not fire. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/**
 * Global keyboard shortcuts. Keys look like "n", "/", "mod+k" (mod = ⌘ on Mac, Ctrl elsewhere)
 * or "g t" for a two-key sequence. Plain keys are ignored while typing in a field.
 */
export function useHotkeys(map: HotkeyMap) {
  const mapRef = useRef(map);
  useEffect(() => {
    mapRef.current = map;
  });

  useEffect(() => {
    let pending: string | null = null;
    let pendingTimer = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      const combo = mod ? `mod+${key}` : key;
      const handlers = mapRef.current;

      if (mod) {
        const handler = handlers[combo];
        if (handler) run(handler, event);
        return;
      }
      if (event.altKey || isTyping(event.target)) return;

      const sequence = pending ? `${pending} ${key}` : null;
      if (sequence && handlers[sequence]) {
        pending = null;
        run(handlers[sequence], event);
        return;
      }
      if (Object.keys(handlers).some((k) => k.startsWith(`${key} `))) {
        pending = key;
        window.clearTimeout(pendingTimer);
        pendingTimer = window.setTimeout(() => (pending = null), 1000);
        return;
      }
      pending = null;
      const handler = handlers[key];
      if (handler) run(handler, event);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(pendingTimer);
    };
  }, []);
}

export const isMac =
  typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent);
export const modKey = isMac ? '⌘' : 'Ctrl';
