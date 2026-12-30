import { compareISO, daysInclusive, listMonthStarts, monthStart, parseISODate } from './dates';
import { interestPesos, splitEven } from './money';

export type FixedCharge = {
  id: string;
  label: string;
  amount: number;
};

export type ExtraItem = {
  id: string;
  label: string;
  amount: number;
};

export type RentSettings = {
  rentPrincipal: number;
  dailyRateBps: number;
  graceDays: number;
  debtStart: string;
  horizonEnd: string;
  timeZone: string;
  personAName: string;
  personBName: string;
  fixedCharges: FixedCharge[];
};

export type MonthProjection = {
  month: string;
  from: string;
  days: number;
  withinGrace: boolean;
  settled: boolean;
  rentPrincipal: number;
  fixedCharges: FixedCharge[];
  fixedTotal: number;
  interest: number;
  subtotal: number;
};

export type Projection = {
  date: string;
  months: MonthProjection[];
  extras: ExtraItem[];
  extrasTotal: number;
  rentTotal: number;
  total: number;
  shareA: number;
  shareB: number;
};

/**
 * Each month is its own debt.
 * Interest is simple and applies only to the rent principal.
 * Fixed charges are added every month and never accrue.
 * Days 1 through graceDays, counted from the 1st, have no interest.
 * From the next day on, interest is principal × daily rate × elapsed days,
 * and elapsed days keep increasing after the month ends.
 */
export function project(input: {
  settings: RentSettings;
  extras: readonly ExtraItem[];
  settledMonths: readonly string[];
  date: string;
}): Projection {
  parseISODate(input.date);
  parseISODate(input.settings.debtStart);

  const settled = new Set(input.settledMonths);
  const fixedCharges = input.settings.fixedCharges;
  const fixedTotal = fixedCharges.reduce((sum, charge) => sum + charge.amount, 0);
  const months: MonthProjection[] = [];

  if (compareISO(input.date, input.settings.debtStart) >= 0) {
    for (const from of listMonthStarts(input.settings.debtStart, input.date)) {
      const days = daysInclusive(from, input.date);
      const withinGrace = days <= input.settings.graceDays;
      const interest = withinGrace
        ? 0
        : interestPesos(input.settings.rentPrincipal, input.settings.dailyRateBps, days);
      const month = from.slice(0, 7);
      months.push({
        month,
        from,
        days,
        withinGrace,
        settled: settled.has(month),
        rentPrincipal: input.settings.rentPrincipal,
        fixedCharges,
        fixedTotal,
        interest,
        subtotal: input.settings.rentPrincipal + fixedTotal + interest,
      });
    }
  }

  const rentTotal = months.reduce((sum, month) => sum + (month.settled ? 0 : month.subtotal), 0);
  const extrasTotal = input.extras.reduce((sum, extra) => sum + extra.amount, 0);
  const total = rentTotal + extrasTotal;
  const shares = splitEven(total);

  return {
    date: input.date,
    months,
    extras: [...input.extras],
    extrasTotal,
    rentTotal,
    total,
    shareA: shares.shareA,
    shareB: shares.shareB,
  };
}

export function selectableBounds(today: string, settings: Pick<RentSettings, 'debtStart' | 'horizonEnd'>): {
  min: string;
  max: string;
} {
  const max = settings.horizonEnd;
  let min = compareISO(today, settings.debtStart) > 0 ? today : monthStart(settings.debtStart);
  if (compareISO(min, max) > 0) min = max;
  return { min, max };
}

export function initialDate(today: string, settings: Pick<RentSettings, 'debtStart' | 'horizonEnd'>): string {
  const bounds = selectableBounds(today, settings);
  if (compareISO(today, bounds.min) < 0) return bounds.min;
  if (compareISO(today, bounds.max) > 0) return bounds.max;
  return today;
}
