import { useMemo } from 'react';
import { useParams } from 'react-router';
import { FolderX, ListTodo, Pencil } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/misc';
import { cn } from '@/lib/cn';
import { QuickAdd } from '@/features/tasks/components/QuickAdd';
import { TaskSection } from '@/features/tasks/components/TaskSection';
import { isDone, selectByProject } from '@/features/tasks/selectors';
import { PROJECT_DOT } from '@/features/tasks/styles';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';

export function ProjectPage() {
  const { projectId = '' } = useParams();
  const project = useTaskStore((s) => s.projects.find((p) => p.id === projectId));
  const tasks = useTaskStore((s) => s.tasks);
  const setProjectDialog = useUiStore((s) => s.setProjectDialog);

  const { open, done } = useMemo(
    () => ({
      open: selectByProject(tasks, projectId),
      done: tasks.filter((t) => t.projectId === projectId && isDone(t)),
    }),
    [tasks, projectId],
  );

  if (!project) {
    return (
      <Page title="Project not found">
        <EmptyState
          icon={<FolderX />}
          title="This project does not exist"
          description="It may have been deleted, or it lives on another device."
        />
      </Page>
    );
  }

  const total = open.length + done.length;
  const pct = total ? Math.round((done.length / total) * 100) : 0;

  return (
    <Page
      title={project.name}
      icon={<span className={cn('m-1.5 size-3.5 rounded-full', PROJECT_DOT[project.color])} />}
      subtitle={total ? `${done.length} of ${total} done · ${pct}%` : 'No tasks yet'}
      actions={
        <Button
          variant="ghost"
          size="sm"
          icon={<Pencil />}
          onClick={() => setProjectDialog({ id: project.id })}
        >
          Edit
        </Button>
      }
    >
      <QuickAdd defaults={{ projectId: project.id }} className="mb-6" />
      <TaskSection
        title="Open"
        tasks={open}
        hideProject
        empty={<EmptyInline />}
      />
      <TaskSection title="Completed" tasks={done} hideProject defaultOpen={false} />
    </Page>
  );
}

function EmptyInline() {
  return (
    <span className="inline-flex items-center gap-2">
      <ListTodo className="size-4" aria-hidden /> No open tasks in this project.
    </span>
  );
}
