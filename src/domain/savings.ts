import type { Transaction } from '@/db/transactions';
import { monthKey, money } from '@/domain/overview';
import { formatRupees, type Money } from '@/utils/money';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type MonthlySavings = {
  /** `YYYY-MM` */
  month: string;
  /** e.g. `Nov` */
  shortLabel: string;
  /** Income minus expenses for the month; negative when overspent. */
  net: Money;
  /** True once the month has ended; only complete months count toward Total Saved. */
  complete: boolean;
};

/**
 * One row per month that has at least one transaction, newest first.
 * Net = income - expenses (integer cents). Months with no transactions are skipped.
 */
export function buildMonthlySavings(transactions: Transaction[], now: Date): MonthlySavings[] {
  const current = monthKey(now);
  const byMonth = new Map<string, number>();
  for (const t of transactions) {
    const key = t.date.slice(0, 7);
    const signed = t.type === 'income' ? t.amount.cents : -t.amount.cents;
    byMonth.set(key, (byMonth.get(key) ?? 0) + signed);
  }
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([month, cents]) => ({
      month,
      shortLabel: SHORT_MONTHS[Number(month.slice(5, 7)) - 1],
      net: money(cents),
      complete: month < current,
    }));
}

/** Sum of net savings across completed months (may be negative). */
export function totalSaved(rows: MonthlySavings[]): Money {
  return money(rows.filter((r) => r.complete).reduce((s, r) => s + r.net.cents, 0));
}

/** History line such as `Nov savings 10000` or `Nov savings -5000`. */
export function savingsHistoryLabel(row: MonthlySavings): string {
  return `${row.shortLabel} savings ${row.net.cents / 100}`;
}

/** Display form of the net amount, e.g. `+Rs 10,000` / `-Rs 5,000`. */
export function formatNet(row: MonthlySavings): string {
  return formatRupees(row.net, row.net.cents >= 0 ? '+' : '−');
}
