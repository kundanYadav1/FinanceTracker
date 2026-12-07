import type { Transaction, TransactionType } from '@/db/transactions';
import { isBsInRange } from '@/domain/calendar/bs';
import { formatDate, type CalendarKind } from '@/domain/calendar/format';
import { monthOf, monthRange, monthTitle, shiftViewMonth, yearRange, type DateRange } from '@/domain/calendar/month';

export type { DateRange } from '@/domain/calendar/month';

export type RangePreset = 'all' | 'this-month' | 'last-month' | 'last-3-months' | 'this-year' | 'custom';

export const RANGE_PRESETS: { value: RangePreset; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-3-months', label: 'Last 3 months' },
  { value: 'this-year', label: 'This year' },
  { value: 'custom', label: 'Custom' },
];

export type HistoryFilter = {
  type: 'all' | TransactionType;
  /** Empty = every category. */
  categoryIds: string[];
  preset: RangePreset;
  /** Inclusive AD date keys; null = all time. */
  range: DateRange | null;
  search: string;
};

export const EMPTY_FILTER: HistoryFilter = { type: 'all', categoryIds: [], preset: 'all', range: null, search: '' };

/** BS month boundaries need the BS table; outside it, fall back to AD. */
function effectiveCalendar(today: string, calendar: CalendarKind): CalendarKind {
  return calendar === 'BS' && isBsInRange(today) ? 'BS' : 'AD';
}

/**
 * The date range for a preset, in the user's calendar: in BS mode "This month" is the current BS month
 * and "This year" is Baisakh–Chaitra. `custom` and `all` have no fixed range (null).
 */
export function presetRange(preset: RangePreset, today: string, calendar: CalendarKind): DateRange | null {
  const cal = effectiveCalendar(today, calendar);
  const current = monthOf(today, cal);
  switch (preset) {
    case 'this-month':
      return monthRange(current, cal);
    case 'last-month': {
      const prev = shiftViewMonth(current, -1, cal);
      return prev ? monthRange(prev, cal) : null;
    }
    case 'last-3-months': {
      const start = shiftViewMonth(current, -2, cal) ?? current;
      return { from: monthRange(start, cal).from, to: monthRange(current, cal).to };
    }
    case 'this-year':
      return yearRange(current.year, cal);
    default:
      return null;
  }
}

/** Custom ranges are normalised so `from` is never after `to`. */
export function orderedRange(a: string, b: string): DateRange {
  return a <= b ? { from: a, to: b } : { from: b, to: a };
}

export function isFilterActive(filter: HistoryFilter): boolean {
  return (
    filter.type !== 'all' || filter.categoryIds.length > 0 || filter.range !== null || filter.search.trim() !== ''
  );
}

export function applyHistoryFilter(
  transactions: Transaction[],
  filter: HistoryFilter,
  categoryName: (id: string) => string,
): Transaction[] {
  const needle = filter.search.trim().toLowerCase();
  const categories = filter.categoryIds.length ? new Set(filter.categoryIds) : null;
  const { range } = filter;
  return transactions.filter((t) => {
    if (filter.type !== 'all' && t.type !== filter.type) return false;
    if (categories && !categories.has(t.categoryId)) return false;
    if (range) {
      const day = t.date.slice(0, 10);
      if (day < range.from || day > range.to) return false;
    }
    if (needle && !`${categoryName(t.categoryId)} ${t.note ?? ''} ${t.place ?? ''}`.toLowerCase().includes(needle)) {
      return false;
    }
    return true;
  });
}

export type CurrencyTotals = { currency: string; incomeCents: number; expenseCents: number; netCents: number };
export type HistorySummary = { count: number; totals: CurrencyTotals[] };

/** Income, expense and net per currency (never mixed), in integer minor units. */
export function summarize(transactions: Transaction[]): HistorySummary {
  const byCurrency = new Map<string, CurrencyTotals>();
  for (const t of transactions) {
    const currency = t.amount.currency;
    let row = byCurrency.get(currency);
    if (!row) {
      row = { currency, incomeCents: 0, expenseCents: 0, netCents: 0 };
      byCurrency.set(currency, row);
    }
    if (t.type === 'income') row.incomeCents += t.amount.cents;
    else row.expenseCents += t.amount.cents;
    row.netCents = row.incomeCents - row.expenseCents;
  }
  return { count: transactions.length, totals: [...byCurrency.values()] };
}

/** Human label for the active range: "Poush 2081", "Year 2081", "1 Poush 2081 – 15 Magh 2081". */
export function rangeLabel(filter: HistoryFilter, today: string, calendar: CalendarKind): string | null {
  const { range, preset } = filter;
  if (!range) return null;
  const cal = effectiveCalendar(today, calendar);
  const current = monthOf(today, cal);
  switch (preset) {
    case 'this-month':
      return monthTitle(current, cal);
    case 'last-month': {
      const prev = shiftViewMonth(current, -1, cal);
      return prev ? monthTitle(prev, cal) : 'Last month';
    }
    case 'last-3-months':
      return 'Last 3 months';
    case 'this-year':
      return cal === 'BS' ? `Year ${current.year}` : String(current.year);
    default:
      return range.from === range.to
        ? formatDate(range.from, calendar)
        : `${formatDate(range.from, calendar)} – ${formatDate(range.to, calendar)}`;
  }
}
