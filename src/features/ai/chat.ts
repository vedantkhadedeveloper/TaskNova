/**
 * Sends a message to Nova. Lives outside React so any surface (the assistant
 * page, the command palette) can start a conversation; progress is tracked in
 * the UI store.
 */
import { AiError, callAi } from '@/lib/ai-client';
import { todayIso, userTimeZone } from '@/lib/dates';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';
import { openTaskContext } from './context';

/** The API accepts up to 30 messages; older turns are left out of the request. */
const HISTORY_LIMIT = 20;
const MAX_MESSAGE_LENGTH = 4000;

let inFlight: AbortController | null = null;

export async function sendChatMessage(text: string): Promise<void> {
  const content = text.trim().slice(0, MAX_MESSAGE_LENGTH);
  const ui = useUiStore.getState();
  if (!content || ui.chatBusy) return;

  ui.pushChat({ role: 'user', content });
  useUiStore.setState({ chatBusy: true });
  const controller = new AbortController();
  inFlight = controller;

  const messages = useUiStore
    .getState()
    .chat.filter((m) => !m.error)
    .slice(-HISTORY_LIMIT)
    .map(({ role, content: c }) => ({ role, content: c.slice(0, MAX_MESSAGE_LENGTH) }));

  try {
    const { reply } = await callAi(
      {
        action: 'chat',
        today: todayIso(),
        timeZone: userTimeZone(),
        messages,
        tasks: openTaskContext(useTaskStore.getState().tasks),
      },
      controller.signal,
    );
    useUiStore.getState().pushChat({ role: 'assistant', content: reply });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    useUiStore.getState().pushChat({
      role: 'assistant',
      content: e instanceof AiError ? e.message : 'Something went wrong. Try again.',
      error: true,
    });
  } finally {
    if (inFlight === controller) {
      inFlight = null;
      useUiStore.setState({ chatBusy: false });
    }
  }
}

/** Removes the last failed turn (question and error) and asks again. */
export function retryLastMessage(): void {
  const { chat } = useUiStore.getState();
  const index = chat.findLastIndex((m) => m.role === 'user');
  if (index === -1) return;
  const question = chat[index]!.content;
  useUiStore.setState({ chat: chat.slice(0, index) });
  void sendChatMessage(question);
}

/** Cancels a pending reply and clears the conversation. */
export function resetChat(): void {
  inFlight?.abort();
  inFlight = null;
  useUiStore.setState({ chat: [], chatBusy: false });
}
