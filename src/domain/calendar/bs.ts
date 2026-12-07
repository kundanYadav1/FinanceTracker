/**
 * Bikram Sambat (BS) ⇄ Gregorian (AD) conversion (ADR-0016).
 *
 * Dates are always stored as AD `YYYY-MM-DD`; BS is only an input/display adapter.
 * BS month lengths are not computable by formula, so they come from a published table
 * (data from nepali-date-converter, MIT). Supported range: BS 2000-01-01 … 2090-12-end.
 */

export type BsDate = { year: number; month: number; day: number };

export const BS_MONTHS = [
  'Baisakh',
  'Jestha',
  'Asar',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
] as const;

export const BS_FIRST_YEAR = 2000;

/** Days in each month, one row per BS year starting at BS_FIRST_YEAR. */
const MONTH_DAYS: readonly (readonly number[])[] = [
  [30,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,31,32,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,31,29,30,30,29,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,31,32,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [30,32,31,32,31,31,29,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,29,30,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,31,32,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,32,31,32,31,30,30,30,29,29,30,30],
  [31,32,31,32,31,30,30,30,29,30,29,31],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,31,30,29,30,29,30,30],
  [31,31,32,31,31,30,30,30,29,30,30,30],
  [31,32,31,32,30,31,30,30,29,30,30,30],
  [30,32,31,32,31,30,30,30,29,30,30,30],
  [31,31,32,31,31,31,30,30,29,30,30,30],
  [30,31,32,32,30,31,30,30,29,30,30,30],
  [30,32,31,32,31,30,30,30,29,30,30,30],
  [30,32,31,32,31,30,30,30,29,30,30,30]
];

export const BS_LAST_YEAR = BS_FIRST_YEAR + MONTH_DAYS.length - 1;

/** BS 2000-01-01 (1 Baisakh 2000) fell on AD 1943-04-14. */
const ANCHOR_AD_UTC = Date.UTC(1943, 3, 14);
const DAY_MS = 86_400_000;

export class BsRangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BsRangeError';
  }
}

function yearRow(year: number): readonly number[] {
  const row = MONTH_DAYS[year - BS_FIRST_YEAR];
  if (!Number.isInteger(year) || !row) {
    throw new BsRangeError(`BS year ${year} is outside ${BS_FIRST_YEAR}–${BS_LAST_YEAR}.`);
  }
  return row;
}

/** Number of days in a BS month (month is 1–12). */
export function bsDaysInMonth(year: number, month: number): number {
  const days = yearRow(year)[month - 1];
  if (days === undefined) throw new BsRangeError(`BS month ${month} is not 1–12.`);
  return days;
}

export function bsDaysInYear(year: number): number {
  return yearRow(year).reduce((a, b) => a + b, 0);
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function parseAd(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) throw new BsRangeError(`"${dateKey}" is not a YYYY-MM-DD date.`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Converts an AD `YYYY-MM-DD` date key to BS. */
export function adToBs(dateKey: string): BsDate {
  let remaining = Math.round((parseAd(dateKey) - ANCHOR_AD_UTC) / DAY_MS);
  if (remaining < 0) throw new BsRangeError(`${dateKey} is before BS ${BS_FIRST_YEAR}.`);
  let year = BS_FIRST_YEAR;
  for (;;) {
    const days = bsDaysInYear(year); // throws past the end of the table
    if (remaining < days) break;
    remaining -= days;
    year += 1;
  }
  const row = yearRow(year);
  let month = 0;
  while (remaining >= row[month]) {
    remaining -= row[month];
    month += 1;
  }
  return { year, month: month + 1, day: remaining + 1 };
}

/** Converts a BS date to an AD `YYYY-MM-DD` date key. */
export function bsToAd({ year, month, day }: BsDate): string {
  if (!Number.isInteger(day) || day < 1 || day > bsDaysInMonth(year, month)) {
    throw new BsRangeError(`BS ${year}-${month}-${day} is not a valid date.`);
  }
  let days = day - 1;
  for (let y = BS_FIRST_YEAR; y < year; y += 1) days += bsDaysInYear(y);
  const row = yearRow(year);
  for (let m = 0; m < month - 1; m += 1) days += row[m];
  const d = new Date(ANCHOR_AD_UTC + days * DAY_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Weekday (0 = Sunday) of the first day of a BS month. */
export function bsWeekdayOfFirst(year: number, month: number): number {
  return new Date(parseAd(bsToAd({ year, month, day: 1 }))).getUTCDay();
}

export function isBsInRange(dateKey: string): boolean {
  try {
    adToBs(dateKey);
    return true;
  } catch {
    return false;
  }
}
