/**
 * Pomodoro timer state. Time is tracked as an absolute end timestamp rather
 * than by counting ticks, so the timer stays accurate when the tab is in the
 * background (browsers throttle timers there) and across page navigation.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useTaskStore, type Settings } from '@/stores/task-store';

export type FocusPhase = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';

/** A long break replaces every Nth short break. */
export const LONG_BREAK_EVERY = 4;

export const PHASE_LABEL: Record<FocusPhase, string> = {
  focus: 'Focus',
  short: 'Short break',
  long: 'Long break',
};

export function phaseMinutes(phase: FocusPhase, settings: Settings): number {
  if (phase === 'focus') return settings.focusMinutes;
  if (phase === 'short') return settings.shortBreakMinutes;
  return settings.longBreakMinutes;
}

/** What comes after `phase`, given how many focus sessions finished this cycle. */
export function nextPhase(phase: FocusPhase, focusCount: number): FocusPhase {
  if (phase !== 'focus') return 'focus';
  return focusCount > 0 && focusCount % LONG_BREAK_EVERY === 0 ? 'long' : 'short';
}

interface FocusState {
  phase: FocusPhase;
  status: TimerStatus;
  /** Epoch ms when the running phase ends. */
  endsAt: number | null;
  /** Remaining time while paused. */
  pausedRemainingMs: number | null;
  taskId: string | null;
  /** Focus sessions completed in the current cycle. */
  focusCount: number;

  start: () => void;
  pause: () => void;
  reset: () => void;
  /** Ends the current phase now. Focus time is only logged when it ran to the end. */
  skip: () => void;
  setPhase: (phase: FocusPhase) => void;
  setTask: (taskId: string | null) => void;
  /** Called by the ticker when `endsAt` has passed. Returns the phase that finished. */
  finish: () => FocusPhase;
}

const settings = () => useTaskStore.getState().settings;
const durationMs = (phase: FocusPhase) => phaseMinutes(phase, settings()) * 60_000;

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      phase: 'focus',
      status: 'idle',
      endsAt: null,
      pausedRemainingMs: null,
      taskId: null,
      focusCount: 0,

      start: () => {
        const { status, pausedRemainingMs, phase } = get();
        if (status === 'running') return;
        const remaining =
          status === 'paused' && pausedRemainingMs ? pausedRemainingMs : durationMs(phase);
        set({ status: 'running', endsAt: Date.now() + remaining, pausedRemainingMs: null });
      },

      pause: () => {
        const { status, endsAt } = get();
        if (status !== 'running' || !endsAt) return;
        set({
          status: 'paused',
          endsAt: null,
          pausedRemainingMs: Math.max(0, endsAt - Date.now()),
        });
      },

      reset: () => set({ status: 'idle', endsAt: null, pausedRemainingMs: null }),

      skip: () => {
        const { phase, focusCount } = get();
        set({
          phase: nextPhase(phase, focusCount),
          status: 'idle',
          endsAt: null,
          pausedRemainingMs: null,
        });
      },

      setPhase: (phase) => set({ phase, status: 'idle', endsAt: null, pausedRemainingMs: null }),

      setTask: (taskId) => set({ taskId }),

      finish: () => {
        const { phase, focusCount, taskId } = get();
        let count = focusCount;
        if (phase === 'focus') {
          count += 1;
          useTaskStore.getState().logFocusSession(settings().focusMinutes, taskId);
        }
        const next = nextPhase(phase, count);
        set({
          phase: next,
          status: 'idle',
          endsAt: null,
          pausedRemainingMs: null,
          focusCount: next === 'focus' && phase === 'long' ? 0 : count,
        });
        return phase;
      },
    }),
    {
      name: 'tasknova-focus',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ phase, status, endsAt, pausedRemainingMs, taskId, focusCount }) => ({
        phase,
        status,
        endsAt,
        pausedRemainingMs,
        taskId,
        focusCount,
      }),
    },
  ),
);

/** Milliseconds left in the current phase at time `now`. */
export function remainingMs(
  state: Pick<FocusState, 'status' | 'endsAt' | 'pausedRemainingMs' | 'phase'>,
  now: number,
): number {
  if (state.status === 'running' && state.endsAt) {
    return Math.min(durationMs(state.phase), Math.max(0, state.endsAt - now));
  }
  if (state.status === 'paused' && state.pausedRemainingMs !== null) return state.pausedRemainingMs;
  return durationMs(state.phase);
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
