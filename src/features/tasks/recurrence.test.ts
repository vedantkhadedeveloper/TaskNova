import { describe, expect, it } from 'vitest';
import { nextOccurrence } from './recurrence';

describe('nextOccurrence', () => {
  it('steps by the rule from the due date', () => {
    expect(nextOccurrence('2026-12-16', 'daily', '2026-12-16')).toBe('2026-12-17');
    expect(nextOccurrence('2026-12-16', 'weekly', '2026-12-16')).toBe('2026-12-23');
    expect(nextOccurrence('2026-01-31', 'monthly', '2026-01-31')).toBe('2026-02-28');
    expect(nextOccurrence('2028-02-29', 'yearly', '2028-02-29')).toBe('2029-02-28');
  });

  it('skips weekends for weekday tasks', () => {
    // 2026-12-18 is a Friday.
    expect(nextOccurrence('2026-12-18', 'weekdays', '2026-12-18')).toBe('2026-12-21');
  });

  it('skips occurrences already in the past', () => {
    expect(nextOccurrence('2026-12-01', 'daily', '2026-12-16')).toBe('2026-12-17');
    expect(nextOccurrence('2026-12-01', 'weekly', '2026-12-16')).toBe('2026-12-22');
  });

  it('uses today when there is no due date', () => {
    expect(nextOccurrence(null, 'daily', '2026-12-16')).toBe('2026-12-17');
  });
});
