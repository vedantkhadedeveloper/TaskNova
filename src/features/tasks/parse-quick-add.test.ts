import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from './parse-quick-add';

// Wednesday, 16 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 16, 10, 0);
const parse = (text: string) => parseQuickAdd(text, NOW);

describe('parseQuickAdd', () => {
  it('returns plain text unchanged', () => {
    expect(parse('Buy milk')).toEqual({
      title: 'Buy milk',
      priority: 'none',
      tags: [],
      dueDate: null,
      dueTime: null,
      estimateMinutes: null,
      recurrence: null,
    });
  });

  it('extracts tags, priority, date, time and estimate together', () => {
    expect(parse('Send invoice to Acme fri 5pm #work #Finance !high ~1h30m')).toEqual({
      title: 'Send invoice to Acme',
      priority: 'high',
      tags: ['work', 'finance'],
      dueDate: '2026-12-18',
      dueTime: '17:00',
      estimateMinutes: 90,
      recurrence: null,
    });
  });

  it.each([
    ['today', '2026-12-16'],
    ['tomorrow', '2026-12-17'],
    ['tmrw', '2026-12-17'],
    ['wednesday', '2026-12-16'],
    ['next wed', '2026-12-23'],
    ['on monday', '2026-12-21'],
    ['next week', '2026-12-21'],
    ['this weekend', '2026-12-19'],
    ['in 3 days', '2026-12-19'],
    ['in two weeks', '2026-12-30'],
    ['in a month', '2027-01-16'],
    ['dec 25', '2026-12-25'],
    ['25th december', '2026-12-25'],
    ['jan 5', '2027-01-05'],
    ['by 2027-03-01', '2027-03-01'],
  ])('parses the date in "Do it %s"', (phrase, expected) => {
    const result = parse(`Do it ${phrase}`);
    expect(result.dueDate).toBe(expected);
    expect(result.title).toBe('Do it');
  });

  it.each([
    ['at 5pm', '17:00'],
    ['5:30 pm', '17:30'],
    ['12am', '00:00'],
    ['12pm', '12:00'],
    ['17:45', '17:45'],
    ['at 3', '15:00'],
    ['at 9', '09:00'],
    ['noon', '12:00'],
  ])('parses the time in "Call %s"', (phrase, expected) => {
    const result = parse(`Call ${phrase}`);
    expect(result.dueTime).toBe(expected);
    expect(result.dueDate).toBe('2026-12-16');
    expect(result.title).toBe('Call');
  });

  it('gives tonight a default evening time', () => {
    expect(parse('Read tonight')).toMatchObject({ dueDate: '2026-12-16', dueTime: '20:00' });
  });

  it.each([
    ['!!!', 'high'],
    ['p1', 'high'],
    ['!!', 'medium'],
    ['!med', 'medium'],
    ['p3', 'low'],
    ['!low', 'low'],
  ])('maps %s to %s priority', (token, expected) => {
    expect(parse(`Task ${token}`).priority).toBe(expected);
  });

  it('does not treat words that merely contain keywords as dates', () => {
    const result = parse('Update the Monday.com board and fix sunday-school notes');
    expect(result.dueDate).toBeNull();
    expect(result.title).toBe('Update the Monday.com board and fix sunday-school notes');
  });

  it('ignores invalid calendar dates', () => {
    expect(parse('Pay rent feb 30').dueDate).toBeNull();
  });

  it('falls back to the raw input when only metadata was typed', () => {
    expect(parse('#work').title).toBe('#work');
  });

  it('deduplicates tags', () => {
    expect(parse('A #x #X #y').tags).toEqual(['x', 'y']);
  });

  it('understands repeat rules', () => {
    expect(parse('Stand-up every weekday 9:30am')).toMatchObject({
      title: 'Stand-up',
      recurrence: 'weekdays',
      dueDate: '2026-12-16',
      dueTime: '09:30',
    });
    expect(parse('Water plants daily')).toMatchObject({
      title: 'Water plants',
      recurrence: 'daily',
      dueDate: '2026-12-16',
    });
    expect(parse('Pay rent monthly jan 1')).toMatchObject({
      title: 'Pay rent',
      recurrence: 'monthly',
      dueDate: '2027-01-01',
    });
    // "every friday" starts on the next Friday and repeats weekly.
    expect(parse('Review week every friday')).toMatchObject({
      title: 'Review week',
      recurrence: 'weekly',
      dueDate: '2026-12-18',
    });
    expect(parse('Every Monday is great').recurrence).toBe('weekly');
  });
});
