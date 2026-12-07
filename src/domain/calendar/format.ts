import { adToBs, BS_MONTHS, isBsInRange } from './bs';

/** Which calendar dates are entered and shown in. Storage is always AD (ADR-0016). */
export type CalendarKind = 'AD' | 'BS';

export const AD_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const AD_MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isCalendarKind(value: unknown): value is CalendarKind {
  return value === 'AD' || value === 'BS';
}

function splitAd(dateKey: string): [number, number, number] {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  return [y, m, d];
}

/**
 * `5 Poush 2081` (BS) or `20 Dec 2024` (AD). Pass `withYear: false` for `5 Poush` / `20 Dec`.
 * BS dates outside the supported table fall back to AD so nothing ever fails to render.
 */
export function formatDate(dateKey: string, calendar: CalendarKind, { withYear = true } = {}): string {
  if (calendar === 'BS' && isBsInRange(dateKey)) {
    const bs = adToBs(dateKey);
    return `${bs.day} ${BS_MONTHS[bs.month - 1]}${withYear ? ` ${bs.year}` : ''}`;
  }
  const [y, m, d] = splitAd(dateKey);
  return `${d} ${AD_MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`;
}

/** Formats in the chosen calendar and, for BS, adds the AD date in brackets: `5 Poush 2081 (20 Dec 2024)`. */
export function formatDateWithAd(dateKey: string, calendar: CalendarKind): string {
  const main = formatDate(dateKey, calendar);
  return calendar === 'BS' && isBsInRange(dateKey) ? `${main} (${formatDate(dateKey, 'AD')})` : main;
}
