import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { PROJECT_DOT } from '@/features/tasks/styles';
import { PROJECT_COLORS, type Project, type ProjectColor } from '@/features/tasks/types';
import { useTaskStore } from '@/stores/task-store';
import { toast, useUiStore } from '@/stores/ui-store';

/** Create or edit a project. Opened through `useUiStore().setProjectDialog`. */
export function ProjectDialog() {
  const state = useUiStore((s) => s.projectDialog);
  const close = () => useUiStore.getState().setProjectDialog(null);
  const project = useTaskStore((s) =>
    state && state !== 'new' ? s.projects.find((p) => p.id === state.id) : undefined,
  );
  const open = state === 'new' || Boolean(project);

  return (
    <Dialog open={open} onClose={close} title={project ? 'Edit project' : 'New project'}>
      {open && <ProjectForm key={project?.id ?? 'new'} project={project} onDone={close} />}
    </Dialog>
  );
}

function ProjectForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const [name, setName] = useState(project?.name ?? '');
  const [color, setColor] = useState<ProjectColor>(project?.color ?? 'indigo');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const taskCount = useTaskStore((s) =>
    project ? s.tasks.filter((t) => t.projectId === project.id).length : 0,
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const store = useTaskStore.getState();
    if (project) {
      store.updateProject(project.id, { name: trimmed, color });
    } else {
      const created = store.addProject(trimmed, color);
      void navigate(`/projects/${created.id}`);
    }
    onDone();
  };

  const remove = () => {
    if (!project) return;
    useTaskStore.getState().deleteProject(project.id);
    toast(`Deleted project “${project.name}”. Its tasks moved to the Inbox.`);
    if (location.pathname === `/projects/${project.id}`) void navigate('/inbox');
    onDone();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 p-5">
      <Field label="Name">
        {(props) => (
          <Input
            {...props}
            autoFocus
            value={name}
            maxLength={60}
            placeholder="e.g. Website relaunch"
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Color
        </legend>
        <div className="flex gap-2">
          {PROJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={cn(
                'flex size-8 items-center justify-center rounded-full text-white ring-offset-2 transition dark:ring-offset-zinc-900',
                PROJECT_DOT[c],
                color === c ? 'ring-2 ring-zinc-400' : 'hover:scale-110',
              )}
            >
              {color === c && <Check className="size-4" />}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-2 flex items-center gap-2">
        {project &&
          (confirmDelete ? (
            <Button variant="danger" size="sm" onClick={remove}>
              Delete{taskCount ? ` (keeps ${taskCount} tasks)` : ''}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete project
            </Button>
          ))}
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            {project ? 'Save' : 'Create project'}
          </Button>
        </div>
      </div>
    </form>
  );
}
