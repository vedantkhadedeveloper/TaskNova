import { useMemo } from 'react';
import { useParams } from 'react-router';
import { Hash } from 'lucide-react';
import { Page } from '@/components/Page';
import { EmptyState } from '@/components/ui/misc';
import { TaskList } from '@/features/tasks/components/TaskRow';
import { selectByTag } from '@/features/tasks/selectors';
import { useTaskStore } from '@/stores/task-store';

export function TagPage() {
  const { tag = '' } = useParams();
  const tasks = useTaskStore((s) => s.tasks);
  const tagged = useMemo(() => selectByTag(tasks, tag), [tasks, tag]);

  return (
    <Page
      title={`#${tag}`}
      icon={<Hash className="text-accent-500" />}
      subtitle="Open tasks with this tag."
    >
      {tagged.length ? (
        <TaskList tasks={tagged} />
      ) : (
        <EmptyState icon={<Hash />} title="No open tasks with this tag" />
      )}
    </Page>
  );
}
