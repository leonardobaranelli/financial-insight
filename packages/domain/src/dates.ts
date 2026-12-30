export type CivilDate = {
  y: number;
  m: number;
  d: number;
};

export function parseISODate(iso: string): CivilDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new Error(`Invalid date: ${iso}`);
  }

  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d) {
    throw new Error(`Invalid date: ${iso}`);
  }

  return { y, m, d };
}

export function formatISODate(date: CivilDate): string {
  const month = String(date.m).padStart(2, '0');
  const day = String(date.d).padStart(2, '0');
  return `${date.y}-${month}-${day}`;
}

export function compareISO(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function monthKey(iso: string): string {
  parseISODate(iso);
  return iso.slice(0, 7);
}

export function monthStart(iso: string): string {
  return `${monthKey(iso)}-01`;
}

export function addMonths(iso: string, count: number): string {
  const current = parseISODate(monthStart(iso));
  const shifted = new Date(Date.UTC(current.y, current.m - 1 + count, 1));
  return formatISODate({
    y: shifted.getUTCFullYear(),
    m: shifted.getUTCMonth() + 1,
    d: 1,
  });
}

export function diffDays(from: string, to: string): number {
  const start = parseISODate(from);
  const end = parseISODate(to);
  const ms = Date.UTC(end.y, end.m - 1, end.d) - Date.UTC(start.y, start.m - 1, start.d);
  return Math.round(ms / 86_400_000);
}

export function daysInclusive(from: string, to: string): number {
  return diffDays(from, to) + 1;
}

export function daysInMonth(iso: string): number {
  const current = parseISODate(monthStart(iso));
  return new Date(Date.UTC(current.y, current.m, 0)).getUTCDate();
}

/** Monday is 0, Sunday is 6. */
export function mondayIndex(iso: string): number {
  const current = parseISODate(iso);
  const sundayBased = new Date(Date.UTC(current.y, current.m - 1, current.d)).getUTCDay();
  return (sundayBased + 6) % 7;
}

export function clampDate(iso: string, min: string, max: string): string {
  if (compareISO(iso, min) < 0) return min;
  if (compareISO(iso, max) > 0) return max;
  return iso;
}

export function listMonthStarts(from: string, to: string): string[] {
  const end = monthStart(to);
  const months: string[] = [];
  let cursor = monthStart(from);

  while (compareISO(cursor, end) <= 0) {
    months.push(cursor);
    if (months.length > 600) {
      throw new Error('Date range is too large');
    }
    cursor = addMonths(cursor, 1);
  }

  return months;
}

export function todayInTimeZone(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  const year = read('year');
  const month = read('month');
  const day = read('day');
  if (!year || !month || !day) {
    throw new Error(`Could not resolve today in ${timeZone}`);
  }

  return `${year}-${month}-${day}`;
}
