import { BS_FIRST_YEAR, BS_LAST_YEAR } from './bs';
import { monthGrid, monthOf, monthRange, monthTitle, shiftViewMonth, yearRange } from './month';

describe('calendar month view', () => {
  it('finds the month of a date in either calendar', () => {
    expect(monthOf('2024-12-30', 'AD')).toEqual({ year: 2024, month: 12 });
    expect(monthOf('2024-12-30', 'BS')).toEqual({ year: 2081, month: 9 });
    expect(monthTitle({ year: 2081, month: 9 }, 'BS')).toBe('Poush 2081');
    expect(monthTitle({ year: 2024, month: 12 }, 'AD')).toBe('December 2024');
  });

  it('builds an AD month grid', () => {
    const grid = monthGrid({ year: 2024, month: 2 }, 'AD');
    expect(grid.days).toHaveLength(29); // leap year
    expect(grid.leadingBlanks).toBe(4); // 1 Feb 2024 was a Thursday
    expect(grid.days[28].dateKey).toBe('2024-02-29');
  });

  it('builds a BS month grid whose days map to consecutive AD dates', () => {
    const grid = monthGrid({ year: 2081, month: 1 }, 'BS');
    expect(grid.leadingBlanks).toBe(6); // 1 Baisakh 2081 = Sat 13 Apr 2024
    expect(grid.days[0].dateKey).toBe('2024-04-13');
    expect(grid.days).toHaveLength(31);
    expect(grid.days[30].dateKey).toBe('2024-05-13');
  });

  it('moves between months and across years', () => {
    expect(shiftViewMonth({ year: 2081, month: 12 }, 1, 'BS')).toEqual({ year: 2082, month: 1 });
    expect(shiftViewMonth({ year: 2024, month: 1 }, -1, 'AD')).toEqual({ year: 2023, month: 12 });
  });

  it('stops at the edges of the BS table', () => {
    expect(shiftViewMonth({ year: BS_FIRST_YEAR, month: 1 }, -1, 'BS')).toBeNull();
    expect(shiftViewMonth({ year: BS_LAST_YEAR, month: 12 }, 1, 'BS')).toBeNull();
  });
});

describe('month and year ranges', () => {
  it('spans whole months and years in both calendars', () => {
    expect(monthRange({ year: 2024, month: 2 }, 'AD')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(monthRange({ year: 2081, month: 9 }, 'BS')).toEqual({ from: '2024-12-16', to: '2025-01-13' });
    expect(yearRange(2024, 'AD')).toEqual({ from: '2024-01-01', to: '2024-12-31' });
    expect(yearRange(2081, 'BS')).toEqual({ from: '2024-04-13', to: '2025-04-13' });
  });
});
