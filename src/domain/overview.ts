import { BUDGET_WARNING_PERCENT } from '@/domain/budget';
import type { Transaction } from '@/db/transactions';
import type { Money } from '@/utils/money';
import { formatDate, type CalendarKind } from './calendar/format';

export const DEFAULT_CURRENCY = 'INR';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local calendar date as YYYY-MM-DD. */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Month key `offset` months before (negative) or after `d`. */
export function shiftMonth(d: Date, offset: number): string {
  return monthKey(new Date(d.getFullYear(), d.getMonth() + offset, 1));
}

export function monthLabel(d: Date): string {
  return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]} ${d.getFullYear()}`;
}

/** `20 Nov` (AD) or `5 Poush` (BS), or `Today` / `Yesterday` relative to `now`. */
export function dateGroupLabel(dateKey: string, now: Date, calendar: CalendarKind = 'AD'): string {
  if (dateKey === toDateKey(now)) return 'Today';
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dateKey === toDateKey(yesterday)) return 'Yesterday';
  if (calendar === 'BS') return formatDate(dateKey, 'BS', { withYear: false });
  const [, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function daysLeftInMonth(now: Date): number {
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return last - now.getDate();
}

function inMonth(t: Transaction, key: string): boolean {
  return t.date.slice(0, 7) === key;
}

export function sumMonth(transactions: Transaction[], type: 'income' | 'expense', key: string): number {
  return transactions
    .filter((t) => t.type === type && inMonth(t, key))
    .reduce((sum, t) => sum + t.amount.cents, 0);
}

export type DateGroup = { dateKey: string; label: string; netCents: number; rows: Transaction[] };

/** Group transactions by day, newest day first. `netCents` is income minus expenses. */
export function groupByDate(transactions: Transaction[], now: Date, calendar: CalendarKind = 'AD'): DateGroup[] {
  const map = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const key = t.date.slice(0, 10);
    const list = map.get(key);
    if (list) list.push(t);
    else map.set(key, [t]);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([dateKey, rows]) => ({
      dateKey,
      label: dateGroupLabel(dateKey, now, calendar),
      netCents: rows.reduce((s, t) => s + (t.type === 'income' ? t.amount.cents : -t.amount.cents), 0),
      rows,
    }));
}

/** Progress-bar state for a percent of budget used (80% warns, strictly above 100% is over). */
export function budgetState(percent: number): 'ok' | 'warn' | 'over' {
  return percent > 100 ? 'over' : percent >= BUDGET_WARNING_PERCENT ? 'warn' : 'ok';
}

export function money(cents: number, currency = DEFAULT_CURRENCY): Money {
  return { currency, cents };
}
