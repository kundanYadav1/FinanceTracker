/// <reference types="jest" />

import { groupByDate } from './overview';
import type { Transaction } from '@/db/transactions';

describe('groupByDate at 50,000 transactions (NFR-001.2)', () => {
  it('groups and sorts within a generous budget', () => {
    const rows: Transaction[] = Array.from({ length: 50_000 }, (_, i) => {
      const day = new Date(Date.UTC(2022, 0, 1) + (i % 1500) * 86_400_000).toISOString();
      return {
        id: `t${i}`,
        type: i % 5 === 0 ? 'income' : 'expense',
        amount: { currency: 'INR', cents: 100 + i },
        categoryId: 'cat_food',
        date: day,
        isRecurring: false,
        createdAt: day,
        updatedAt: day,
      };
    });
    const start = Date.now();
    const groups = groupByDate(rows, new Date('2026-01-01T00:00:00Z'));
    const elapsed = Date.now() - start;
    expect(groups).toHaveLength(1500);
    expect(groups[0].dateKey > groups[1].dateKey).toBe(true);
    expect(elapsed).toBeLessThan(1000);
  });
});
