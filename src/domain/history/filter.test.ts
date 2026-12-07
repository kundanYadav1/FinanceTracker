import type { Transaction } from '@/db/transactions';

import {
  applyHistoryFilter,
  EMPTY_FILTER,
  isFilterActive,
  orderedRange,
  presetRange,
  rangeLabel,
  summarize,
  type HistoryFilter,
} from './filter';

let seq = 0;
const tx = (over: Partial<Transaction> & Pick<Transaction, 'date'>): Transaction => ({
  id: `t${(seq += 1)}`,
  type: 'expense',
  amount: { currency: 'INR', cents: 10_000 },
  categoryId: 'cat_food',
  isRecurring: false,
  createdAt: '',
  updatedAt: '',
  ...over,
});

const names: Record<string, string> = { cat_food: 'Food', cat_transport: 'Transport', cat_salary: 'Salary' };
const name = (id: string) => names[id] ?? id;
const filter = (over: Partial<HistoryFilter>): HistoryFilter => ({ ...EMPTY_FILTER, ...over });

describe('presetRange', () => {
  // 30 Dec 2024 = 15 Poush 2081.
  const today = '2024-12-30';

  it('uses AD months and years in AD mode', () => {
    expect(presetRange('this-month', today, 'AD')).toEqual({ from: '2024-12-01', to: '2024-12-31' });
    expect(presetRange('last-month', today, 'AD')).toEqual({ from: '2024-11-01', to: '2024-11-30' });
    expect(presetRange('last-3-months', today, 'AD')).toEqual({ from: '2024-10-01', to: '2024-12-31' });
    expect(presetRange('this-year', today, 'AD')).toEqual({ from: '2024-01-01', to: '2024-12-31' });
  });

  it('crosses the AD year boundary', () => {
    expect(presetRange('last-month', '2025-01-15', 'AD')).toEqual({ from: '2024-12-01', to: '2024-12-31' });
  });

  it('uses BS months and years in BS mode', () => {
    expect(presetRange('this-month', today, 'BS')).toEqual({ from: '2024-12-16', to: '2025-01-13' }); // Poush 2081
    expect(presetRange('last-month', today, 'BS')).toEqual({ from: '2024-11-16', to: '2024-12-15' }); // Mangsir 2081
    expect(presetRange('this-year', today, 'BS')).toEqual({ from: '2024-04-13', to: '2025-04-13' }); // 2081
  });

  it('has no fixed range for all time and custom', () => {
    expect(presetRange('all', today, 'BS')).toBeNull();
    expect(presetRange('custom', today, 'AD')).toBeNull();
  });
});

describe('applyHistoryFilter', () => {
  const rows = [
    tx({ date: '2024-12-01', categoryId: 'cat_food', note: 'Momo', place: 'Thamel' }),
    tx({ date: '2024-12-15', categoryId: 'cat_transport', note: 'Bus' }),
    tx({ date: '2024-12-31', categoryId: 'cat_food', note: 'Rice' }),
    tx({ date: '2025-01-01', categoryId: 'cat_food', note: 'Tea' }),
    tx({ date: '2024-12-10', type: 'income', categoryId: 'cat_salary', amount: { currency: 'INR', cents: 500_000 } }),
  ];
  const notes = (f: HistoryFilter) => applyHistoryFilter(rows, f, name).map((t) => t.note ?? t.categoryId);

  it('returns everything with no filter', () => {
    expect(notes(EMPTY_FILTER)).toHaveLength(rows.length);
  });

  it('includes both ends of the date range', () => {
    expect(notes(filter({ range: { from: '2024-12-01', to: '2024-12-31' } }))).toEqual([
      'Momo',
      'Bus',
      'Rice',
      'cat_salary',
    ]);
  });

  it('combines several categories, type, range and search', () => {
    expect(notes(filter({ categoryIds: ['cat_food', 'cat_transport'] }))).toEqual(['Momo', 'Bus', 'Rice', 'Tea']);
    expect(notes(filter({ type: 'income' }))).toEqual(['cat_salary']);
    expect(
      notes(filter({ categoryIds: ['cat_food'], range: { from: '2024-12-01', to: '2024-12-31' }, search: 'thamel' })),
    ).toEqual(['Momo']);
  });

  it('searches category names too', () => {
    expect(notes(filter({ search: 'transport' }))).toEqual(['Bus']);
  });
});

describe('summarize', () => {
  it('totals income, expenses and net in minor units', () => {
    const s = summarize([
      tx({ date: '2024-12-01', amount: { currency: 'INR', cents: 12_550 } }),
      tx({ date: '2024-12-02', amount: { currency: 'INR', cents: 1 } }),
      tx({ date: '2024-12-03', type: 'income', amount: { currency: 'INR', cents: 100_000 } }),
    ]);
    expect(s).toEqual({
      count: 3,
      totals: [{ currency: 'INR', incomeCents: 100_000, expenseCents: 12_551, netCents: 87_449 }],
    });
  });

  it('never adds different currencies together', () => {
    const s = summarize([
      tx({ date: '2024-12-01', amount: { currency: 'INR', cents: 100 } }),
      tx({ date: '2024-12-01', amount: { currency: 'USD', cents: 5 } }),
    ]);
    expect(s.totals.map((t) => [t.currency, t.expenseCents])).toEqual([
      ['INR', 100],
      ['USD', 5],
    ]);
  });

  it('is empty for no rows', () => {
    expect(summarize([])).toEqual({ count: 0, totals: [] });
  });
});

describe('filter helpers', () => {
  it('knows when a filter is active', () => {
    expect(isFilterActive(EMPTY_FILTER)).toBe(false);
    expect(isFilterActive(filter({ search: '   ' }))).toBe(false);
    expect(isFilterActive(filter({ type: 'expense' }))).toBe(true);
    expect(isFilterActive(filter({ categoryIds: ['cat_food'] }))).toBe(true);
    expect(isFilterActive(filter({ range: { from: '2024-12-01', to: '2024-12-31' } }))).toBe(true);
    expect(isFilterActive(filter({ search: 'tea' }))).toBe(true);
  });

  it('orders custom ranges', () => {
    expect(orderedRange('2024-12-31', '2024-12-01')).toEqual({ from: '2024-12-01', to: '2024-12-31' });
  });

  it('labels ranges in the chosen calendar', () => {
    const today = '2024-12-30';
    const range = presetRange('this-month', today, 'BS');
    expect(rangeLabel(filter({ preset: 'this-month', range }), today, 'BS')).toBe('Poush 2081');
    expect(rangeLabel(filter({ preset: 'this-month', range: presetRange('this-month', today, 'AD') }), today, 'AD')).toBe(
      'December 2024',
    );
    expect(rangeLabel(filter({ preset: 'this-year', range: presetRange('this-year', today, 'BS') }), today, 'BS')).toBe(
      'Year 2081',
    );
    expect(
      rangeLabel(filter({ preset: 'custom', range: { from: '2024-12-16', to: '2024-12-30' } }), today, 'BS'),
    ).toBe('1 Poush 2081 – 15 Poush 2081');
    expect(rangeLabel(EMPTY_FILTER, today, 'BS')).toBeNull();
  });
});
