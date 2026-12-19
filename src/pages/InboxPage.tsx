import { useMemo } from 'react';
import { Inbox } from 'lucide-react';
import { Page } from '@/components/Page';
import { EmptyState } from '@/components/ui/misc';
import { InboxTriage } from '@/features/ai/InboxTriage';
import { QuickAdd } from '@/features/tasks/components/QuickAdd';
import { TaskList } from '@/features/tasks/components/TaskRow';
import { selectInbox } from '@/features/tasks/selectors';
import { useTaskStore } from '@/stores/task-store';

export function InboxPage() {
  const tasks = useTaskStore((s) => s.tasks);
  const inbox = useMemo(() => selectInbox(tasks), [tasks]);

  return (
    <Page
      title="Inbox"
      icon={<Inbox className="text-sky-500" />}
      subtitle="Open tasks that are not in a project yet."
    >
      <QuickAdd className="mb-4" />
      <InboxTriage inbox={inbox} />
      {inbox.length ? (
        <TaskList tasks={inbox} />
      ) : (
        <EmptyState
          icon={<Inbox />}
          title="Inbox zero"
          description="Capture anything on your mind. Sort it into projects later."
        />
      )}
    </Page>
  );
}
