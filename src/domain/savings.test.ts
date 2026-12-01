import type { Transaction } from '@/db/transactions';
import { buildMonthlySavings, savingsHistoryLabel, totalSaved } from '@/domain/savings';

jest.mock('@/db/database', () => ({ getDatabase: jest.fn() }));

let n = 0;
function tx(type: 'income' | 'expense', date: string, rupees: number): Transaction {
  return {
    id: String(n++),
    type,
    amount: { currency: 'INR', cents: rupees * 100 },
    categoryId: 'cat_food',
    date,
    isRecurring: false,
  } as Transaction;
}

const now = new Date(2026, 11, 1); // 1 Dec 2026

describe('monthly savings', () => {
  it('surplus month gives positive history row', () => {
    const rows = buildMonthlySavings([tx('income', '2026-11-02', 50000), tx('expense', '2026-11-10', 40000)], now);
    expect(savingsHistoryLabel(rows[0])).toBe('Nov savings 10000');
    expect(totalSaved(rows).cents).toBe(1_000_000);
  });

  it('overspent month subtracts from total', () => {
    const rows = buildMonthlySavings(
      [
        tx('income', '2026-10-02', 20000),
        tx('expense', '2026-10-05', 10000),
        tx('income', '2026-11-02', 10000),
        tx('expense', '2026-11-10', 15000),
      ],
      now,
    );
    expect(savingsHistoryLabel(rows[0])).toBe('Nov savings -5000');
    expect(totalSaved(rows).cents).toBe(500_000);
  });

  it('excludes the current month from total but lists it', () => {
    const rows = buildMonthlySavings([tx('income', '2026-12-01', 9000)], now);
    expect(rows).toHaveLength(1);
    expect(rows[0].complete).toBe(false);
    expect(totalSaved(rows).cents).toBe(0);
  });

  it('skips months without transactions and sorts newest first', () => {
    const rows = buildMonthlySavings([tx('income', '2026-08-01', 1), tx('income', '2026-11-01', 1)], now);
    expect(rows.map((r) => r.month)).toEqual(['2026-11', '2026-08']);
  });
});
