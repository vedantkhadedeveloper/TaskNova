/**
 * Offline natural-language parser for the quick-add box.
 *
 *   "Send invoice to Acme fri 5pm #work !high ~30m"
 *   → { title: "Send invoice to Acme", dueDate: <next Friday>, dueTime: "17:00",
 *       tags: ["work"], priority: "high", estimateMinutes: 30 }
 *
 * It runs on every keystroke for the live preview, so it is synchronous and
 * deterministic. The AI parser (`/api/ai`, action "parse") handles richer input
 * such as several tasks in one sentence; this one always works, even offline.
 */
import { addDays, addMonths, addWeeks, isValid, nextMonday, startOfDay } from 'date-fns';
import { toIsoDate } from '@/lib/dates';
import type { Priority, Recurrence } from './types';

export interface QuickAddResult {
  title: string;
  priority: Priority;
  tags: string[];
  dueDate: string | null;
  dueTime: string | null;
  estimateMinutes: number | null;
  recurrence: Recurrence | null;
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  weds: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const PRIORITY_TOKENS: Record<string, Priority> = {
  '!!!': 'high',
  '!1': 'high',
  '!h': 'high',
  '!high': 'high',
  '!urgent': 'high',
  p1: 'high',
  '!!': 'medium',
  '!2': 'medium',
  '!m': 'medium',
  '!med': 'medium',
  '!medium': 'medium',
  p2: 'medium',
  '!3': 'low',
  '!l': 'low',
  '!low': 'low',
  p3: 'low',
};

const WEEKDAY_RE = Object.keys(WEEKDAYS)
  .sort((a, b) => b.length - a.length)
  .join('|');
const MONTH_RE = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length)
  .join('|');
/** Optional words that introduce a date and should be removed with it. */
const LEAD = String.raw`(?:(?:due|by|on)\s+)?`;
/** Token boundary that, unlike \b, works next to symbols such as # and !. */
const START = String.raw`(?<=^|\s)`;
const END = String.raw`(?=$|\s|[,.;](?:\s|$))`;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toTime(hour: number, minute: number): string | null {
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

function to24h(hour: number, meridiem: string | undefined): number {
  if (!meridiem) return hour;
  const pm = meridiem.toLowerCase().startsWith('p');
  if (hour === 12) return pm ? 12 : 0;
  return pm ? hour + 12 : hour;
}

/** Next date (today included unless `strictlyAfter`) falling on `weekday`. */
function upcomingWeekday(today: Date, weekday: number, strictlyAfter: boolean): Date {
  let diff = (weekday - today.getDay() + 7) % 7;
  if (diff === 0 && strictlyAfter) diff = 7;
  return addDays(today, diff);
}

export function parseQuickAdd(input: string, now: Date = new Date()): QuickAddResult {
  const today = startOfDay(now);
  let text = ` ${input} `;
  let priority: Priority = 'none';
  const tags: string[] = [];
  let date: Date | null = null;
  let time: string | null = null;
  let estimateMinutes: number | null = null;
  let recurrence: Recurrence | null = null;

  /** Applies `re` once; when the callback returns true the match is cut from the text. */
  const take = (re: RegExp, onMatch: (m: RegExpExecArray) => boolean) => {
    const m = re.exec(text);
    if (m && onMatch(m)) {
      text = `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}`;
    }
  };

  // #tags (all of them)
  text = text.replace(new RegExp(`${START}#([\\p{L}\\p{N}_\\-/]+)`, 'gu'), (_, tag: string) => {
    const normalized = tag.toLowerCase();
    if (!tags.includes(normalized)) tags.push(normalized);
    return ' ';
  });

  // Priority: !high, !!, p1 ... (the last one wins)
  text = text.replace(
    new RegExp(`${START}(!!!|!!|![123hlm]|!high|!urgent|!med|!medium|!low|p[123])${END}`, 'gi'),
    (token: string) => {
      priority = PRIORITY_TOKENS[token.toLowerCase()] ?? priority;
      return ' ';
    },
  );

  // Estimate: ~30m, ~2h, ~1h30m, ~1.5h
  take(new RegExp(`${START}~(?:(\\d+(?:\\.\\d+)?)h)?(?:(\\d+)m(?:in)?)?${END}`, 'i'), (m) => {
    if (!m[1] && !m[2]) return false;
    const minutes = Math.round(Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0));
    if (minutes <= 0 || minutes > 24 * 60) return false;
    estimateMinutes = minutes;
    return true;
  });

  // Recurrence: "every day", "daily", "every weekday", "every monday", "monthly" ...
  take(
    new RegExp(
      `${START}(?:every\\s+(day|weekday|week|month|year|${WEEKDAY_RE})|(daily|weekly|monthly|yearly|weekdays))${END}`,
      'i',
    ),
    (m) => {
      const word = (m[1] ?? m[2])!.toLowerCase();
      const map: Record<string, Recurrence> = {
        day: 'daily',
        daily: 'daily',
        weekday: 'weekdays',
        weekdays: 'weekdays',
        week: 'weekly',
        weekly: 'weekly',
        month: 'monthly',
        monthly: 'monthly',
        year: 'yearly',
        yearly: 'yearly',
      };
      if (map[word]) {
        recurrence = map[word];
      } else {
        // "every friday" repeats weekly, starting on the next Friday.
        recurrence = 'weekly';
        date = upcomingWeekday(today, WEEKDAYS[word]!, false);
      }
      return true;
    },
  );

  // Time: "at 5pm", "5:30 pm", "17:30", "at 9", "noon"
  take(
    new RegExp(
      `${START}(?:at\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.)${END}`,
      'i',
    ),
    (m) => {
      const hour = Number(m[1]);
      if (hour < 1 || hour > 12) return false;
      time = toTime(to24h(hour, m[3]), Number(m[2] ?? 0));
      return time !== null;
    },
  );
  if (!time) {
    take(new RegExp(`${START}(?:at\\s+)?([01]?\\d|2[0-3]):([0-5]\\d)${END}`, 'i'), (m) => {
      time = toTime(Number(m[1]), Number(m[2]));
      return time !== null;
    });
  }
  if (!time) {
    take(new RegExp(`${START}at\\s+(\\d{1,2})${END}`, 'i'), (m) => {
      const hour = Number(m[1]);
      if (hour > 23) return false;
      // "at 3" almost always means the afternoon.
      time = toTime(hour >= 1 && hour <= 6 ? hour + 12 : hour, 0);
      return time !== null;
    });
  }
  if (!time) {
    take(new RegExp(`${START}(?:at\\s+)?(noon|midday|midnight)${END}`, 'i'), (m) => {
      time = m[1]!.toLowerCase() === 'midnight' ? '00:00' : '12:00';
      return true;
    });
  }

  // Dates, most specific first.
  const dateRules: Array<[RegExp, (m: RegExpExecArray) => Date | null]> = [
    [
      new RegExp(`${START}${LEAD}(\\d{4})-(\\d{2})-(\\d{2})${END}`, 'i'),
      (m) => {
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return isValid(d) && d.getMonth() === Number(m[2]) - 1 ? d : null;
      },
    ],
    [
      new RegExp(
        `${START}${LEAD}(${MONTH_RE})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?${END}`,
        'i',
      ),
      (m) => monthDay(today, MONTHS[m[1]!.toLowerCase()]!, Number(m[2]), m[3]),
    ],
    [
      new RegExp(
        `${START}${LEAD}(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_RE})\\.?(?:,?\\s+(\\d{4}))?${END}`,
        'i',
      ),
      (m) => monthDay(today, MONTHS[m[2]!.toLowerCase()]!, Number(m[1]), m[3]),
    ],
    [
      new RegExp(`${START}in\\s+(\\d{1,3}|a|an|one|two|three)\\s+(day|week|month)s?${END}`, 'i'),
      (m) => {
        const words: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3 };
        const n = words[m[1]!.toLowerCase()] ?? Number(m[1]);
        const unit = m[2]!.toLowerCase();
        if (unit === 'day') return addDays(today, n);
        if (unit === 'week') return addWeeks(today, n);
        return addMonths(today, n);
      },
    ],
    [
      new RegExp(`${START}${LEAD}(?:(next|this)\\s+)?(${WEEKDAY_RE})${END}`, 'i'),
      (m) => {
        const day = upcomingWeekday(today, WEEKDAYS[m[2]!.toLowerCase()]!, false);
        return m[1]?.toLowerCase() === 'next' ? addWeeks(day, 1) : day;
      },
    ],
    [new RegExp(`${START}${LEAD}next\\s+week${END}`, 'i'), () => nextMonday(today)],
    [new RegExp(`${START}${LEAD}next\\s+month${END}`, 'i'), () => addMonths(today, 1)],
    [
      new RegExp(`${START}${LEAD}(?:this\\s+)?weekend${END}`, 'i'),
      () => upcomingWeekday(today, 6, false),
    ],
    [new RegExp(`${START}${LEAD}(tomorrow|tmrw|tmr)${END}`, 'i'), () => addDays(today, 1)],
    [
      new RegExp(`${START}${LEAD}(today|tonight|tod)${END}`, 'i'),
      (m) => {
        if (m[1]!.toLowerCase() === 'tonight' && !time) time = '20:00';
        return today;
      },
    ],
  ];
  for (const [re, toDate] of date ? [] : dateRules) {
    take(re, (m) => {
      const d = toDate(m);
      if (!d) return false;
      date = d;
      return true;
    });
    if (date) break;
  }

  // A time with no date means today, and so does a repeat rule with no start.
  if ((time || recurrence) && !date) date = today;

  const title = text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim()
    .replace(/^[,.;:]\s*/, '');

  return {
    title: title || input.trim(),
    priority,
    tags,
    dueDate: date ? toIsoDate(date) : null,
    dueTime: time,
    estimateMinutes,
    recurrence,
  };
}

function monthDay(today: Date, month: number, day: number, year: string | undefined): Date | null {
  const y = year ? Number(year) : today.getFullYear();
  let d = new Date(y, month, day);
  if (!isValid(d) || d.getMonth() !== month) return null;
  // "Jan 5" typed in December means next January.
  if (!year && d < today) d = new Date(y + 1, month, day);
  return d;
}
