import { useEffect } from 'react';
import { useFocusStore, formatClock, PHASE_LABEL, type FocusPhase } from './focus-store';
import { useFocusClock } from './useFocusClock';
import { toast } from '@/stores/ui-store';

/** Short two-tone chime made with Web Audio, so no sound file is needed. */
function chime() {
  try {
    const ctx = new AudioContext();
    const play = (freq: number, at: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.65);
    };
    play(880, 0);
    play(1320, 0.18);
    window.setTimeout(() => void ctx.close(), 1200);
  } catch {
    // Audio is a nicety; ignore browsers that block it.
  }
}

function announce(finished: FocusPhase) {
  const message =
    finished === 'focus'
      ? 'Focus session complete. Time for a break!'
      : 'Break over. Ready to focus?';
  chime();
  toast(message, { tone: 'success', duration: 8000 });
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    new Notification('TaskNova', { body: message, icon: '/favicon.svg' });
  }
}

/**
 * Mounted once in the app shell: finishes phases on time wherever the user is,
 * and shows the countdown in the tab title.
 */
export function FocusTicker() {
  const status = useFocusStore((s) => s.status);
  const phase = useFocusStore((s) => s.phase);
  const ms = useFocusClock();

  useEffect(() => {
    if (status === 'running' && ms <= 0) {
      announce(useFocusStore.getState().finish());
    }
  }, [status, ms]);

  useEffect(() => {
    if (status !== 'running') return;
    const previous = document.title;
    document.title = `${formatClock(ms)} · ${PHASE_LABEL[phase]}`;
    return () => {
      document.title = previous;
    };
  }, [status, ms, phase]);

  return null;
}
