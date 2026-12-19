/** Ephemeral UI state: overlays, toasts, AI availability, assistant chat. Not persisted. */
import { create } from 'zustand';
import type { AiStatus } from '@shared/ai-contract';
import { createId } from '@/lib/id';

export interface Toast {
  id: string;
  message: string;
  tone: 'default' | 'success' | 'error';
  action?: { label: string; onClick: () => void };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
}

/** Context passed to the quick-add dialog so new tasks land where the user is. */
export interface QuickAddDefaults {
  dueDate?: string | null;
  projectId?: string | null;
}

/** The latest AI day plan, kept for the session so it survives navigation. */
export interface DayPlan {
  date: string;
  summary: string;
  orderedTaskIds: string[];
  tips: string[];
}

/** `null` closed, `'new'` creating, otherwise the id of the project being edited. */
export type ProjectDialogState = null | 'new' | { id: string };

interface UiState {
  commandOpen: boolean;
  shortcutsOpen: boolean;
  projectDialog: ProjectDialogState;
  quickAdd: { open: boolean; defaults: QuickAddDefaults };
  selectedTaskId: string | null;
  mobileNavOpen: boolean;
  toasts: Toast[];
  aiStatus: AiStatus | null;
  chat: ChatMessage[];
  /** A chat reply is pending. */
  chatBusy: boolean;
  dayPlan: DayPlan | null;

  setCommandOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setProjectDialog: (state: ProjectDialogState) => void;
  openQuickAdd: (defaults?: QuickAddDefaults) => void;
  closeQuickAdd: () => void;
  selectTask: (id: string | null) => void;
  setMobileNavOpen: (open: boolean) => void;
  toast: (
    message: string,
    options?: Partial<Omit<Toast, 'id' | 'message'>> & { duration?: number },
  ) => void;
  dismissToast: (id: string) => void;
  setAiStatus: (status: AiStatus) => void;
  pushChat: (message: Omit<ChatMessage, 'id'>) => void;
  setDayPlan: (plan: DayPlan | null) => void;
}

export const useUiStore = create<UiState>()((set, get) => ({
  commandOpen: false,
  shortcutsOpen: false,
  projectDialog: null,
  quickAdd: { open: false, defaults: {} },
  selectedTaskId: null,
  mobileNavOpen: false,
  toasts: [],
  aiStatus: null,
  chat: [],
  chatBusy: false,
  dayPlan: null,

  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen, commandOpen: false }),
  setProjectDialog: (projectDialog) => set({ projectDialog, commandOpen: false }),
  openQuickAdd: (defaults = {}) => set({ quickAdd: { open: true, defaults }, commandOpen: false }),
  closeQuickAdd: () => set((s) => ({ quickAdd: { ...s.quickAdd, open: false } })),
  selectTask: (selectedTaskId) => set({ selectedTaskId }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),

  toast: (message, { duration = 5000, tone = 'default', action } = {}) => {
    const id = createId();
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone, action }] }));
    window.setTimeout(() => get().dismissToast(id), duration);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setAiStatus: (aiStatus) => set({ aiStatus }),
  pushChat: (message) => set((s) => ({ chat: [...s.chat, { ...message, id: createId() }] })),
  setDayPlan: (dayPlan) => set({ dayPlan }),
}));

export const toast = (...args: Parameters<UiState['toast']>) =>
  useUiStore.getState().toast(...args);
