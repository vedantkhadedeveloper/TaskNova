import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, migrate, STORAGE_VERSION, useTaskStore } from './task-store';
import { todayIso } from '@/lib/dates';

const store = () => useTaskStore.getState();

beforeEach(() => {
  useTaskStore.setState({
    tasks: [],
    projects: [],
    focusSessions: [],
    settings: { ...DEFAULT_SETTINGS },
  });
});

describe('task store', () => {
  it('creates tasks with sane defaults and normalized tags', () => {
    const task = store().addTask({
      title: '  Write report  ',
      tags: ['Work', 'work', ' '],
      subtasks: ['A', ''],
    });
    expect(task).toMatchObject({
      title: 'Write report',
      status: 'todo',
      priority: 'none',
      tags: ['work'],
      completedAt: null,
      dueTime: null,
    });
    expect(task.subtasks.map((s) => s.title)).toEqual(['A']);
    expect(store().tasks).toHaveLength(1);
  });

  it('drops a due time that has no due date', () => {
    expect(store().addTask({ title: 'x', dueTime: '09:00' }).dueTime).toBeNull();
    const t = store().addTask({ title: 'y', dueDate: '2026-12-20', dueTime: '09:00' });
    store().updateTask(t.id, { dueDate: null });
    expect(store().tasks.find((x) => x.id === t.id)!.dueTime).toBeNull();
  });

  it('keeps completedAt in sync with status', () => {
    const { id } = store().addTask({ title: 'x' });
    store().toggleTask(id);
    expect(store().tasks[0]!.status).toBe('done');
    expect(store().tasks[0]!.completedAt).not.toBeNull();
    store().setStatus(id, 'in_progress');
    expect(store().tasks[0]!.completedAt).toBeNull();
    store().updateTask(id, { status: 'done' });
    expect(store().tasks[0]!.completedAt).not.toBeNull();
  });

  it('supports delete with undo', () => {
    const { id } = store().addTask({ title: 'x' });
    const removed = store().deleteTask(id)!;
    expect(store().tasks).toHaveLength(0);
    store().restoreTask(removed);
    store().restoreTask(removed);
    expect(store().tasks).toHaveLength(1);
  });

  it('moves tasks between board columns at a precise index', () => {
    const [a, b, c] = store().addTasks([{ title: 'a' }, { title: 'b' }, { title: 'c' }]);
    store().moveTask(c!.id, 'todo', 0);
    const order = () =>
      store()
        .tasks.filter((t) => t.status === 'todo')
        .sort((x, y) => x.order - y.order)
        .map((t) => t.title);
    expect(order()).toEqual(['c', 'a', 'b']);

    store().moveTask(a!.id, 'done', 0);
    expect(order()).toEqual(['c', 'b']);
    const moved = store().tasks.find((t) => t.id === a!.id)!;
    expect(moved.status).toBe('done');
    expect(moved.completedAt).not.toBeNull();
    expect(b).toBeDefined();
  });

  it('manages subtasks', () => {
    const { id } = store().addTask({ title: 'x' });
    store().addSubtasks(id, ['one', ' ', 'two']);
    const [one, two] = store().tasks[0]!.subtasks;
    store().toggleSubtask(id, one!.id);
    store().renameSubtask(id, two!.id, '');
    expect(store().tasks[0]!.subtasks).toEqual([{ ...one, completed: true }]);
  });

  it('unassigns tasks when their project is deleted', () => {
    const project = store().addProject('Home', 'emerald');
    const { id } = store().addTask({ title: 'x', projectId: project.id });
    store().deleteProject(project.id);
    expect(store().projects).toHaveLength(0);
    expect(store().tasks.find((t) => t.id === id)!.projectId).toBeNull();
  });

  it('round-trips data through export and import', () => {
    store().addTask({ title: 'keep me', tags: ['a'] });
    store().addProject('P', 'rose');
    const backup = JSON.parse(JSON.stringify(store().exportData()));
    store().resetAll();
    expect(store().tasks).toHaveLength(0);
    expect(store().importData(backup)).toEqual({ ok: true });
    expect(store().tasks[0]!.title).toBe('keep me');
    expect(store().projects).toHaveLength(1);
  });

  it('rejects invalid imports without touching data', () => {
    store().addTask({ title: 'safe' });
    const result = store().importData({ version: 1, tasks: [{ title: 42 }] });
    expect(result.ok).toBe(false);
    expect(store().tasks[0]!.title).toBe('safe');
  });

  it('persists to localStorage under a versioned key', () => {
    store().addTask({ title: 'persist me' });
    const raw = JSON.parse(localStorage.getItem('tasknova')!);
    expect(raw.version).toBe(STORAGE_VERSION);
    expect(raw.state.tasks[0].title).toBe('persist me');
  });

  it('schedules the next occurrence when a recurring task is completed', () => {
    const today = todayIso();
    const t = store().addTask({
      title: 'Water plants',
      dueDate: today,
      recurrence: 'daily',
      tags: ['home'],
    });
    const next = store().completeTask(t.id)!;
    expect(next).toBeDefined();
    expect(next.dueDate! > today).toBe(true);
    expect(next).toMatchObject({
      title: 'Water plants',
      recurrence: 'daily',
      status: 'todo',
      tags: ['home'],
    });
    const done = store().tasks.find((x) => x.id === t.id)!;
    expect(done.status).toBe('done');
    expect(done.recurrence).toBeNull();
    // Completing a plain task creates nothing.
    const plain = store().addTask({ title: 'once' });
    expect(store().completeTask(plain.id)).toBeUndefined();
    expect(store().tasks).toHaveLength(3);
  });

  it('migrates v1 data by adding recurrence', () => {
    const migrated = migrate({ tasks: [{ id: 'a', title: 'x' }] }, 1);
    expect(migrated.tasks[0]).toMatchObject({ id: 'a', recurrence: null });
  });
});
