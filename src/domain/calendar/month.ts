import { adToBs, BS_FIRST_YEAR, BS_LAST_YEAR, BS_MONTHS, bsDaysInMonth, bsToAd, bsWeekdayOfFirst, isBsInRange } from './bs';
import { AD_MONTHS_LONG, type CalendarKind } from './format';

/** A month in the given calendar (month is 1–12). */
export type ViewMonth = { year: number; month: number };

export type MonthGrid = {
  /** Weekday of day 1 (0 = Sunday): the number of blank cells before it. */
  leadingBlanks: number;
  /** Every day of the month with its AD storage key. */
  days: { day: number; dateKey: string }[];
};

export const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** The month containing `dateKey` (AD), expressed in `calendar`. Falls back to AD outside the BS table. */
export function monthOf(dateKey: string, calendar: CalendarKind): ViewMonth {
  if (calendar === 'BS' && isBsInRange(dateKey)) {
    const bs = adToBs(dateKey);
    return { year: bs.year, month: bs.month };
  }
  const [y, m] = dateKey.split('-').map(Number);
  return { year: y, month: m };
}

export function monthTitle(view: ViewMonth, calendar: CalendarKind): string {
  return `${(calendar === 'BS' ? BS_MONTHS : AD_MONTHS_LONG)[view.month - 1]} ${view.year}`;
}

/** `view` moved by `delta` months, or null when that leaves the supported BS range. */
export function shiftViewMonth(view: ViewMonth, delta: number, calendar: CalendarKind): ViewMonth | null {
  const index = view.year * 12 + (view.month - 1) + delta;
  const next = { year: Math.floor(index / 12), month: (index % 12) + 1 };
  if (calendar === 'BS' && (next.year < BS_FIRST_YEAR || next.year > BS_LAST_YEAR)) return null;
  return next;
}

export function monthGrid(view: ViewMonth, calendar: CalendarKind): MonthGrid {
  if (calendar === 'BS') {
    const count = bsDaysInMonth(view.year, view.month);
    return {
      leadingBlanks: bsWeekdayOfFirst(view.year, view.month),
      days: Array.from({ length: count }, (_, i) => ({
        day: i + 1,
        dateKey: bsToAd({ year: view.year, month: view.month, day: i + 1 }),
      })),
    };
  }
  const count = new Date(Date.UTC(view.year, view.month, 0)).getUTCDate();
  return {
    leadingBlanks: new Date(Date.UTC(view.year, view.month - 1, 1)).getUTCDay(),
    days: Array.from({ length: count }, (_, i) => ({
      day: i + 1,
      dateKey: `${view.year}-${pad(view.month)}-${pad(i + 1)}`,
    })),
  };
}

/** Inclusive AD date keys: first and last day of `view`. */
export type DateRange = { from: string; to: string };

export function monthRange(view: ViewMonth, calendar: CalendarKind): DateRange {
  const { days } = monthGrid(view, calendar);
  return { from: days[0].dateKey, to: days[days.length - 1].dateKey };
}

/** First and last day of a BS year (Baisakh–Chaitra) or an AD year (Jan–Dec). */
export function yearRange(year: number, calendar: CalendarKind): DateRange {
  if (calendar === 'BS') {
    return { from: monthRange({ year, month: 1 }, 'BS').from, to: monthRange({ year, month: 12 }, 'BS').to };
  }
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}
