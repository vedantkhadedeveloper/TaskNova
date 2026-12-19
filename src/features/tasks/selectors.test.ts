import { describe, expect, it } from 'vitest';
import type { Task } from './types';
import {
  allTags,
  compareTasks,
  currentStreak,
  longestStreak,
  searchTasks,
  selectToday,
  selectUpcoming,
} from './selectors';

let n = 0;
function task(fields: Partial<Task> = {}): Task {
  n += 1;
  return {
    id: `t${n}`,
    title: `Task ${n}`,
    notes: '',
    status: 'todo',
    priority: 'none',
    dueDate: null,
    dueTime: null,
    tags: [],
    projectId: null,
    subtasks: [],
    estimateMinutes: null,
    recurrence: null,
    order: n,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    ...fields,
  };
}

/** A completion timestamp at local noon on the given day, so it never crosses midnight. */
const doneOn = (isoDate: string) =>
  task({ status: 'done', completedAt: new Date(`${isoDate}T12:00:00`).toISOString() });

const NOW = new Date(2026, 11, 16, 9, 0); // Wed 16 Dec 2026
const TODAY = '2026-12-16';

describe('compareTasks', () => {
  it('orders by date, then time, then priority, undated last', () => {
    const items = [
      task({ title: 'undated' }),
      task({ title: 'late', dueDate: '2026-12-20' }),
      task({ title: 'noon', dueDate: TODAY, dueTime: '12:00' }),
      task({ title: 'morning', dueDate: TODAY, dueTime: '08:00' }),
      task({ title: 'high', dueDate: TODAY, priority: 'high' }),
      task({ title: 'low', dueDate: TODAY, priority: 'low' }),
    ];
    expect(items.sort(compareTasks).map((t) => t.title)).toEqual([
      'morning',
      'noon',
      'high',
      'low',
      'late',
      'undated',
    ]);
  });
});

describe('selectToday', () => {
  it('splits overdue from today and hides completed tasks', () => {
    const result = selectToday(
      [
        task({ title: 'old', dueDate: '2026-12-10' }),
        task({ title: 'now', dueDate: TODAY }),
        task({ title: 'done', dueDate: TODAY, status: 'done' }),
        task({ title: 'future', dueDate: '2026-12-17' }),
      ],
      TODAY,
    );
    expect(result.overdue.map((t) => t.title)).toEqual(['old']);
    expect(result.today.map((t) => t.title)).toEqual(['now']);
  });
});

describe('selectUpcoming', () => {
  it('groups the next days and collects the rest under later', () => {
    const { groups, later } = selectUpcoming(
      [
        task({ title: 'tomorrow', dueDate: '2026-12-17' }),
        task({ title: 'far', dueDate: '2027-02-01' }),
      ],
      TODAY,
      7,
    );
    expect(groups).toHaveLength(7);
    expect(groups[0]).toMatchObject({ date: '2026-12-17' });
    expect(groups[0]!.tasks.map((t) => t.title)).toEqual(['tomorrow']);
    expect(later.map((t) => t.title)).toEqual(['far']);
  });
});

describe('searchTasks', () => {
  it('matches every word across title, notes, tags and subtasks', () => {
    const items = [
      task({ title: 'Quarterly report', tags: ['work'] }),
      task({
        title: 'Groceries',
        subtasks: [{ id: 's', title: 'Buy oat milk', completed: false }],
      }),
    ];
    expect(searchTasks(items, 'report #work').map((t) => t.title)).toEqual(['Quarterly report']);
    expect(searchTasks(items, 'OAT')).toHaveLength(1);
    expect(searchTasks(items, '   ')).toHaveLength(0);
  });
});

describe('allTags', () => {
  it('lists tags of open tasks by frequency', () => {
    expect(allTags([task({ tags: ['b', 'a'] }), task({ tags: ['a'] }), doneOn(TODAY)])).toEqual([
      'a',
      'b',
    ]);
  });
});

describe('streaks', () => {
  it('counts consecutive days ending today', () => {
    const items = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-10'].map(doneOn);
    expect(currentStreak(items, NOW)).toBe(3);
  });

  it('keeps yesterday’s streak alive until today ends', () => {
    expect(currentStreak(['2026-12-14', '2026-12-15'].map(doneOn), NOW)).toBe(2);
  });

  it('resets after a missed day', () => {
    expect(currentStreak([doneOn('2026-12-13')], NOW)).toBe(0);
  });

  it('finds the longest run, across month boundaries', () => {
    const items = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-05'].map(doneOn);
    expect(longestStreak(items)).toBe(3);
  });
});
