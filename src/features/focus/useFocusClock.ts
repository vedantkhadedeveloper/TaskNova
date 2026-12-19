import { useEffect, useState } from 'react';
import { remainingMs, useFocusStore } from './focus-store';

/** Remaining time in the current phase, re-rendering a few times a second while running. */
export function useFocusClock(): number {
  const state = useFocusStore();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (state.status !== 'running') return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [state.status]);
  // `now` can lag the start of a run by one tick; remainingMs clamps to the phase length.
  return remainingMs(state, now);
}
