import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowUp, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAiEnabled } from '@/hooks/useAiStatus';
import { cn } from '@/lib/cn';
import { AiNotice } from '@/features/ai/AiNotice';
import { resetChat, retryLastMessage, sendChatMessage } from '@/features/ai/chat';
import { useUiStore, type ChatMessage } from '@/stores/ui-store';

const SUGGESTIONS = [
  'What should I focus on first today?',
  'Which of my tasks are overdue, and how do I catch up?',
  'Help me plan a productive week',
  'I feel overwhelmed. Where do I start?',
];

export default function AssistantPage() {
  useDocumentTitle('Ask Nova');
  const aiEnabled = useAiEnabled();
  const chat = useUiStore((s) => s.chat);
  const busy = useUiStore((s) => s.chatBusy);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [chat.length, busy]);

  // Give the box focus back once Nova has answered.
  useEffect(() => {
    if (!busy) inputRef.current?.focus();
  }, [busy]);

  const send = (text: string) => {
    if (!text.trim() || busy) return;
    setInput('');
    void sendChatMessage(text);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-4 sm:px-6">
      <header className="flex items-center gap-3 pt-6 pb-4 lg:pt-10">
        <div className="from-accent-500 flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br to-fuchsia-500 text-white shadow-sm">
          <Sparkles className="size-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">Ask Nova</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Your AI planning partner. Nova can see your open tasks.
          </p>
        </div>
        {chat.length > 0 && (
          <Button variant="ghost" size="sm" icon={<Trash2 />} onClick={resetChat}>
            Clear
          </Button>
        )}
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto pb-4" aria-live="polite">
        {aiEnabled === false && <AiNotice />}

        {aiEnabled !== false && chat.length === 0 && (
          <div className="mt-8 text-center">
            <p className="text-sm text-zinc-500">Try asking:</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={!aiEnabled}
                  className="hover:border-accent-300 hover:bg-accent-50/50 dark:hover:border-accent-800 dark:hover:bg-accent-950/30 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left text-sm text-zinc-700 shadow-xs transition disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <ol className="flex flex-col gap-4">
          {chat.map((m) => (
            <Message key={m.id} message={m} onRetry={retryLastMessage} />
          ))}
          {busy && (
            <li className="flex items-center gap-2 text-sm text-zinc-500">
              <Spinner /> Nova is thinking…
            </li>
          )}
        </ol>
      </div>

      <form onSubmit={onSubmit} className="sticky bottom-0 pb-4 sm:pb-6">
        <div className="focus-within:border-accent-500 focus-within:ring-accent-500/10 flex items-end gap-2 rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm focus-within:ring-4 dark:border-zinc-800 dark:bg-zinc-900">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={4000}
            disabled={aiEnabled === false}
            placeholder={
              aiEnabled === false
                ? 'AI is turned off'
                : 'Ask about your tasks, priorities or plans…'
            }
            aria-label="Message Nova"
            className="[field-sizing:content] max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm placeholder:text-zinc-400 focus:outline-none"
          />
          <Button
            type="submit"
            variant="ai"
            size="icon"
            aria-label="Send"
            disabled={!input.trim() || busy || !aiEnabled}
          >
            <ArrowUp />
          </Button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-zinc-400">
          Nova can make mistakes. Your task titles, priorities and dates are sent to the AI
          provider.
        </p>
      </form>
    </div>
  );
}

function Message({ message, onRetry }: { message: ChatMessage; onRetry: () => void }) {
  const mine = message.role === 'user';
  return (
    <li className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2.5',
          mine
            ? 'bg-accent-600 dark:bg-accent-500 rounded-br-md text-white'
            : message.error
              ? 'rounded-bl-md border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
              : 'rounded-bl-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900',
        )}
      >
        {mine ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : (
          <Markdown>{message.content}</Markdown>
        )}
        {message.error && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 -ml-2"
            icon={<RotateCcw />}
            onClick={onRetry}
          >
            Retry
          </Button>
        )}
      </div>
    </li>
  );
}
