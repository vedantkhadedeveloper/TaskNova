import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Columns3, Plus } from 'lucide-react';
import { Page } from '@/components/Page';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { TaskCheckbox } from '@/features/tasks/components/TaskCheckbox';
import { TaskMeta } from '@/features/tasks/components/TaskMeta';
import { selectColumn } from '@/features/tasks/selectors';
import { STATUSES, STATUS_LABEL, type Status, type Task } from '@/features/tasks/types';
import { useTaskActions } from '@/features/tasks/useTaskActions';
import { useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';

/** The done column can grow forever; the board shows the most recent ones. */
const DONE_LIMIT = 25;

const COLUMN_ACCENT: Record<Status, string> = {
  todo: 'bg-zinc-400',
  in_progress: 'bg-accent-500',
  done: 'bg-emerald-500',
};

const columnId = (status: Status) => `column:${status}`;

export default function BoardPage() {
  const tasks = useTaskStore((s) => s.tasks);
  const projects = useTaskStore((s) => s.projects);
  const moveTask = useTaskStore((s) => s.moveTask);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [dragging, setDragging] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const columns = useMemo(() => {
    const visible = (t: Task) =>
      projectFilter === 'all' ||
      (projectFilter === 'inbox' ? t.projectId === null : t.projectId === projectFilter);
    return STATUSES.map((status) => {
      let list = selectColumn(tasks, status).filter(visible);
      if (status === 'done') {
        list = [...list].sort((a, b) => ((a.completedAt ?? '') < (b.completedAt ?? '') ? 1 : -1));
      }
      return {
        status,
        total: list.length,
        tasks: status === 'done' ? list.slice(0, DONE_LIMIT) : list,
      };
    });
  }, [tasks, projectFilter]);

  const onDragStart = ({ active }: DragStartEvent) => {
    setDragging(tasks.find((t) => t.id === active.id) ?? null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    if (!over) return;
    const id = String(active.id);
    const overId = String(over.id);

    if (overId.startsWith('column:')) {
      const status = overId.slice('column:'.length) as Status;
      moveTask(id, status, Number.MAX_SAFE_INTEGER);
      return;
    }
    if (overId === id) return;
    const target = tasks.find((t) => t.id === overId);
    if (!target) return;
    // Index within the full column, so filtering by project never scrambles hidden tasks.
    const fullColumn = selectColumn(tasks, target.status).filter((t) => t.id !== id);
    moveTask(
      id,
      target.status,
      fullColumn.findIndex((t) => t.id === overId),
    );
  };

  return (
    <Page
      wide
      title="Board"
      icon={<Columns3 className="text-accent-500" />}
      subtitle="Drag cards between columns to update their status."
      actions={
        <Select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="h-8 w-44"
        >
          <option value="all">All projects</option>
          <option value="inbox">Inbox only</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      }
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {columns.map((col) => (
            <Column
              key={col.status}
              status={col.status}
              tasks={col.tasks}
              total={col.total}
              projectId={
                projectFilter === 'all' || projectFilter === 'inbox' ? null : projectFilter
              }
            />
          ))}
        </div>
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
          {dragging && <CardBody task={dragging} overlay />}
        </DragOverlay>
      </DndContext>
    </Page>
  );
}

function Column({
  status,
  tasks,
  total,
  projectId,
}: {
  status: Status;
  tasks: Task[];
  total: number;
  projectId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status) });
  const addTask = useTaskStore((s) => s.addTask);
  const selectTask = useUiStore((s) => s.selectTask);

  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABEL[status]}
      className={cn(
        'flex min-h-48 flex-col rounded-2xl border bg-zinc-100/60 p-2 transition-colors dark:bg-zinc-900/40',
        isOver
          ? 'border-accent-400 bg-accent-50/60 dark:border-accent-700 dark:bg-accent-950/30'
          : 'border-transparent',
      )}
    >
      <header className="flex h-9 items-center gap-2 px-2 pt-1 pb-2">
        <span className={cn('size-2 rounded-full', COLUMN_ACCENT[status])} aria-hidden />
        <h2 className="text-sm font-semibold">{STATUS_LABEL[status]}</h2>
        <span className="text-xs text-zinc-400 tabular-nums">{total}</span>
        {status !== 'done' && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto"
            aria-label={`Add task to ${STATUS_LABEL[status]}`}
            onClick={() => {
              const task = addTask({ title: 'New task', status, projectId });
              selectTask(task.id);
            }}
          >
            <Plus />
          </Button>
        )}
      </header>
      <ul className="flex flex-1 flex-col gap-2">
        {tasks.map((task) => (
          <Card key={task.id} task={task} />
        ))}
        {tasks.length === 0 && (
          <li className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-300 p-6 text-xs text-zinc-400 dark:border-zinc-700">
            Drop tasks here
          </li>
        )}
      </ul>
      {status === 'done' && total > tasks.length && (
        <Link
          to="/completed"
          className="mt-2 rounded-lg px-2 py-1.5 text-center text-xs font-medium text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
        >
          View all {total} completed
        </Link>
      )}
    </section>
  );
}

const Card = memo(function Card({ task }: { task: Task }) {
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({ id: task.id });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: task.id });
  const selectTask = useUiStore((s) => s.selectTask);

  return (
    <li
      ref={(node) => {
        setDragRef(node);
        setDropRef(node);
      }}
      className={cn('relative touch-manipulation', isDragging && 'opacity-30')}
    >
      {isOver && !isDragging && (
        <div
          className="bg-accent-500 absolute -top-1.5 right-2 left-2 h-0.5 rounded-full"
          aria-hidden
        />
      )}
      <div
        {...listeners}
        {...attributes}
        aria-roledescription="Draggable task"
        aria-label={task.title}
        onClick={() => selectTask(task.id)}
        onKeyDown={(e) => {
          // Space/Enter start a keyboard drag (dnd-kit); "o" opens the task.
          if (e.key === 'o') selectTask(task.id);
          listeners?.onKeyDown?.(e);
        }}
        className="cursor-grab active:cursor-grabbing"
      >
        <CardBody task={task} />
      </div>
    </li>
  );
});

function CardBody({ task, overlay }: { task: Task; overlay?: boolean }) {
  const { toggle } = useTaskActions();
  const done = task.status === 'done';
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-xl border border-zinc-200/80 bg-white p-3 shadow-xs transition hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700',
        overlay && 'ring-accent-500/40 rotate-2 shadow-xl ring-2',
      )}
    >
      <div className="pt-0.5" onPointerDown={(e) => e.stopPropagation()}>
        <TaskCheckbox
          checked={done}
          priority={task.priority}
          onToggle={() => toggle(task.id)}
          label={done ? `Mark “${task.title}” as not done` : `Complete “${task.title}”`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm leading-5 break-words', done && 'text-zinc-400 line-through')}>
          {task.title}
        </p>
        <TaskMeta task={task} />
      </div>
    </div>
  );
}
