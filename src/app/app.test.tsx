import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, useTaskStore } from '@/stores/task-store';
import { useUiStore } from '@/stores/ui-store';
import { todayIso } from '@/lib/dates';
import { routes } from './router';

function renderApp(path = '/today') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  // AI off: the status endpoint reports not configured.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ enabled: false, model: null })),
  );
  useTaskStore.setState({
    tasks: [],
    projects: [],
    focusSessions: [],
    settings: { ...DEFAULT_SETTINGS },
  });
  useUiStore.setState({
    selectedTaskId: null,
    commandOpen: false,
    chat: [],
    dayPlan: null,
    toasts: [],
  });
});

describe('TaskNova app', () => {
  it('adds a task from Today with natural-language parsing', async () => {
    const user = userEvent.setup();
    renderApp('/today');
    const input = await screen.findByRole('textbox', { name: 'New task' });
    await user.type(input, 'Write report #work !high{Enter}');

    const task = useTaskStore.getState().tasks[0]!;
    expect(task).toMatchObject({
      title: 'Write report',
      tags: ['work'],
      priority: 'high',
      dueDate: todayIso(),
    });
    expect(await screen.findByText('Write report')).toBeInTheDocument();
  });

  it('completes a task and offers undo', async () => {
    const user = userEvent.setup();
    useTaskStore.getState().addTask({ title: 'Ship it', dueDate: todayIso() });
    renderApp('/today');
    await user.click(await screen.findByRole('checkbox', { name: 'Complete “Ship it”' }));
    expect(useTaskStore.getState().tasks[0]!.status).toBe('done');

    const toast = await screen.findByText(/Completed “Ship it”/);
    await user.click(
      within(toast.closest('[role="status"]') as HTMLElement).getByRole('button', { name: 'Undo' }),
    );
    expect(useTaskStore.getState().tasks[0]!.status).toBe('todo');
  });

  it('finds a task in the command palette and opens its details', async () => {
    const user = userEvent.setup();
    useTaskStore.getState().addTask({ title: 'Book flights', notes: 'Lisbon in May' });
    renderApp('/inbox');
    await screen.findByText('Book flights');

    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('combobox'), 'lisbon');
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(useUiStore.getState().selectedTaskId).toBe(useTaskStore.getState().tasks[0]!.id),
    );
    expect(await screen.findByDisplayValue('Lisbon in May')).toBeInTheDocument();
  });

  it('navigates with g-shortcuts and shows the empty inbox', async () => {
    const user = userEvent.setup();
    const router = renderApp('/today');
    await screen.findByRole('heading', { name: /Today/ });
    await user.keyboard('gi');
    await waitFor(() => expect(router.state.location.pathname).toBe('/inbox'));
    expect(await screen.findByText('Inbox zero')).toBeInTheDocument();
  });

  it('explains how to enable AI when it is not configured', async () => {
    renderApp('/assistant');
    expect(await screen.findByText('AI features are turned off')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message Nova' })).toBeDisabled();
  });
});

describe('keyboard list navigation', () => {
  it('moves through tasks with j/k and completes with x', async () => {
    const user = userEvent.setup();
    useTaskStore.getState().addTasks([{ title: 'First' }, { title: 'Second' }]);
    renderApp('/inbox');
    await screen.findByText('Second');

    await user.keyboard('jj');
    expect(document.activeElement).toHaveTextContent('Second');
    await user.keyboard('k');
    expect(document.activeElement).toHaveTextContent('First');
    await user.keyboard('x');
    expect(useTaskStore.getState().tasks.find((t) => t.title === 'First')!.status).toBe('done');
  });
});

describe('task details', () => {
  it('keeps unsaved edits when the sheet is closed with Escape', async () => {
    const user = userEvent.setup();
    const task = useTaskStore.getState().addTask({ title: 'Draft memo' });
    renderApp('/inbox');
    await user.click(await screen.findByText('Draft memo'));
    await user.type(await screen.findByRole('textbox', { name: 'Notes' }), 'Mention the budget');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(useUiStore.getState().selectedTaskId).toBeNull());
    expect(useTaskStore.getState().tasks.find((t) => t.id === task.id)!.notes).toBe(
      'Mention the budget',
    );
  });
});
