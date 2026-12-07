import {
  adToBs,
  BS_FIRST_YEAR,
  BS_LAST_YEAR,
  bsDaysInMonth,
  bsDaysInYear,
  BsRangeError,
  bsToAd,
  bsWeekdayOfFirst,
  isBsInRange,
} from './bs';
import { formatDate, formatDateWithAd } from './format';

const DAY_MS = 86_400_000;
const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) + n * DAY_MS);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
};

describe('Bikram Sambat conversion', () => {
  // Nepali New Year (1 Baisakh) dates published by the Government of Nepal.
  it.each([
    [2000, '1943-04-14'],
    [2077, '2020-04-13'],
    [2078, '2021-04-14'],
    [2079, '2022-04-14'],
    [2080, '2023-04-14'],
    [2081, '2024-04-13'],
    [2082, '2025-04-14'],
  ])('1 Baisakh %i is %s', (year, ad) => {
    expect(bsToAd({ year, month: 1, day: 1 })).toBe(ad);
    expect(adToBs(ad)).toEqual({ year, month: 1, day: 1 });
  });

  it('converts a mid-year date both ways', () => {
    // 15 Poush 2081 = 30 Dec 2024
    expect(adToBs('2024-12-30')).toEqual({ year: 2081, month: 9, day: 15 });
    expect(bsToAd({ year: 2081, month: 9, day: 15 })).toBe('2024-12-30');
  });

  it('round-trips every day in the supported range', () => {
    let ad = '1943-04-14';
    let prev = adToBs(ad);
    for (let i = 0; i < 40_000 && isBsInRange(addDays(ad, 1)); i += 1) {
      ad = addDays(ad, 1);
      const bs = adToBs(ad);
      expect(bsToAd(bs)).toBe(ad);
      // Consecutive AD days are consecutive BS days.
      const advancesDay = bs.year === prev.year && bs.month === prev.month && bs.day === prev.day + 1;
      const newMonth = bs.day === 1 && prev.day === bsDaysInMonth(prev.year, prev.month);
      if (!advancesDay && !newMonth) throw new Error(`Gap between ${JSON.stringify(prev)} and ${JSON.stringify(bs)}`);
      prev = bs;
    }
    expect(prev.year).toBe(BS_LAST_YEAR);
  });

  it('has plausible month and year lengths', () => {
    for (let y = BS_FIRST_YEAR; y <= BS_LAST_YEAR; y += 1) {
      expect(bsDaysInYear(y)).toBeGreaterThanOrEqual(365);
      expect(bsDaysInYear(y)).toBeLessThanOrEqual(366);
      for (let m = 1; m <= 12; m += 1) {
        expect(bsDaysInMonth(y, m)).toBeGreaterThanOrEqual(29);
        expect(bsDaysInMonth(y, m)).toBeLessThanOrEqual(32);
      }
    }
  });

  it('reports the weekday of the first of a month', () => {
    // 1 Baisakh 2081 (13 Apr 2024) was a Saturday.
    expect(bsWeekdayOfFirst(2081, 1)).toBe(6);
  });

  it('rejects dates outside the table or invalid days', () => {
    expect(() => adToBs('1943-04-13')).toThrow(BsRangeError);
    expect(() => bsToAd({ year: BS_LAST_YEAR + 1, month: 1, day: 1 })).toThrow(BsRangeError);
    expect(() => bsToAd({ year: 2081, month: 1, day: 40 })).toThrow(BsRangeError);
    expect(() => bsToAd({ year: 2081, month: 13, day: 1 })).toThrow(BsRangeError);
    expect(() => adToBs('not-a-date')).toThrow(BsRangeError);
  });
});

describe('formatDate', () => {
  it('formats in AD and BS', () => {
    expect(formatDate('2024-12-30', 'AD')).toBe('30 Dec 2024');
    expect(formatDate('2024-12-30', 'BS')).toBe('15 Poush 2081');
    expect(formatDate('2024-12-30', 'BS', { withYear: false })).toBe('15 Poush');
    expect(formatDateWithAd('2024-12-30', 'BS')).toBe('15 Poush 2081 (30 Dec 2024)');
    expect(formatDateWithAd('2024-12-30', 'AD')).toBe('30 Dec 2024');
  });

  it('falls back to AD outside the BS table', () => {
    expect(formatDate('1900-01-01', 'BS')).toBe('1 Jan 1900');
  });
});
