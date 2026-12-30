import { describe, expect, it } from 'vitest';
import { daysInclusive, listMonthStarts } from './dates';
import { interestPesos, parsePesos } from './money';
import { initialDate, project, selectableBounds, type RentSettings } from './projection';

const settings: RentSettings = {
  rentPrincipal: 371_994,
  dailyRateBps: 200,
  graceDays: 10,
  debtStart: '2026-12-01',
  horizonEnd: '2027-02-28',
  timeZone: 'America/Argentina/Buenos_Aires',
  personAName: 'Persona 1',
  personBName: 'Persona 2',
  fixedCharges: [{ id: 'water-municipal', label: 'Agua y municipal', amount: 52_127 }],
};

const baseDue = 424_121;

describe('interest on the rent principal', () => {
  it('matches the December table for days 27 through 30', () => {
    expect(interestPesos(371_994, 200, 27)).toBe(200_877);
    expect(interestPesos(371_994, 200, 28)).toBe(208_317);
    expect(interestPesos(371_994, 200, 29)).toBe(215_757);
    expect(interestPesos(371_994, 200, 30)).toBe(223_196);
  });

  it('rounds 2% times the day count, half up', () => {
    expect(interestPesos(371_994, 200, 10)).toBe(74_399);
    expect(interestPesos(371_994, 200, 11)).toBe(81_839);
  });
});

describe('December projection', () => {
  it.each([
    ['2026-12-27', 200_877, 624_998],
    ['2026-12-28', 208_317, 632_438],
    ['2026-12-29', 215_757, 639_878],
    ['2026-12-30', 223_196, 647_317],
  ])('on %s charges %i of interest and totals %i', (date, interest, total) => {
    const result = project({ settings, extras: [], settledMonths: [], date });

    expect(result.months).toHaveLength(1);
    expect(result.months[0]).toMatchObject({
      month: '2026-12',
      days: Number(date.slice(-2)),
      withinGrace: false,
      fixedTotal: 52_127,
      interest,
      subtotal: total,
    });
    expect(result.rentTotal).toBe(total);
    expect(result.total).toBe(total);
    expect(result.shareA).toBe(total / 2);
    expect(result.shareB).toBe(total / 2);
  });

  it('charges only the opening amount inside the grace window', () => {
    const result = project({ settings, extras: [], settledMonths: [], date: '2026-12-10' });
    expect(result.months[0].withinGrace).toBe(true);
    expect(result.months[0].interest).toBe(0);
    expect(result.total).toBe(baseDue);
    expect(result.shareA).toBe(212_060.5);
  });

  it('on day 11 includes the opening 20% plus one more day', () => {
    const result = project({ settings, extras: [], settledMonths: [], date: '2026-12-11' });
    expect(result.months[0].interest).toBe(81_839);
    expect(result.months[0].subtotal).toBe(baseDue + 81_839);
  });
});

describe('later months', () => {
  it('keeps counting December while January and February start their own counters', () => {
    expect(daysInclusive('2026-12-01', '2027-02-28')).toBe(90);
    expect(daysInclusive('2027-01-01', '2027-02-28')).toBe(59);
    expect(daysInclusive('2027-02-01', '2027-02-03')).toBe(3);
    expect(listMonthStarts('2026-12-01', '2027-02-28')).toEqual([
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]);

    const result = project({ settings, extras: [], settledMonths: [], date: '2027-02-28' });
    expect(result.months.map((month) => [month.month, month.days, month.interest, month.subtotal])).toEqual([
      ['2026-12', 90, 669_589, 1_093_710],
      ['2027-01', 59, 438_953, 863_074],
      ['2027-02', 28, 208_317, 632_438],
    ]);
    expect(result.total).toBe(2_589_222);
    expect(result.shareA).toBe(1_294_611);
  });

  it('waives only the month that is still inside its first 10 days', () => {
    const result = project({ settings, extras: [], settledMonths: [], date: '2027-02-03' });
    const february = result.months.find((month) => month.month === '2027-02');
    const december = result.months.find((month) => month.month === '2026-12');

    expect(february).toMatchObject({ days: 3, withinGrace: true, interest: 0, subtotal: baseDue });
    expect(december).toMatchObject({ days: 65, withinGrace: false, interest: interestPesos(371_994, 200, 65) });
  });
});

describe('extras and settled months', () => {
  it('adds one-time extras on top and still splits the grand total', () => {
    const result = project({
      settings,
      extras: [
        { id: 'net', label: 'Internet', amount: 50_000 },
        { id: 'other', label: 'Otra cosa', amount: 124_333 },
      ],
      settledMonths: [],
      date: '2026-12-30',
    });

    expect(result.extrasTotal).toBe(174_333);
    expect(result.total).toBe(647_317 + 174_333);
    expect(result.shareA).toBe(410_825);
    expect(result.shareB).toBe(410_825);
  });

  it('leaves a settled month out of the total', () => {
    const result = project({
      settings,
      extras: [{ id: 'net', label: 'Internet', amount: 50_000 }],
      settledMonths: ['2026-12'],
      date: '2026-12-30',
    });

    expect(result.months[0].settled).toBe(true);
    expect(result.months[0].subtotal).toBe(647_317);
    expect(result.rentTotal).toBe(0);
    expect(result.total).toBe(50_000);
  });

  it('ignores fixed charges when computing interest', () => {
    const withHigherFees = project({
      settings: {
        ...settings,
        fixedCharges: [{ id: 'water-municipal', label: 'Agua y municipal', amount: 90_000 }],
      },
      extras: [],
      settledMonths: [],
      date: '2026-12-30',
    });

    expect(withHigherFees.months[0].interest).toBe(223_196);
    expect(withHigherFees.months[0].subtotal).toBe(371_994 + 90_000 + 223_196);
  });
});

describe('calendar bounds', () => {
  it('starts on today and ends on the horizon', () => {
    expect(selectableBounds('2026-12-30', settings)).toEqual({
      min: '2026-12-30',
      max: '2027-02-28',
    });
    expect(initialDate('2026-12-30', settings)).toBe('2026-12-30');
    expect(initialDate('2027-03-02', settings)).toBe('2027-02-28');
  });
});

describe('parsePesos', () => {
  it('reads Argentine thousand separators', () => {
    expect(parsePesos('50.000')).toBe(50_000);
    expect(parsePesos('124.333')).toBe(124_333);
    expect(parsePesos('50000')).toBe(50_000);
    expect(parsePesos('$ 424.121')).toBe(424_121);
    expect(parsePesos('0', { allowZero: true })).toBe(0);
    expect(parsePesos('0')).toBeNull();
    expect(parsePesos('50,5')).toBeNull();
    expect(parsePesos('2.5')).toBeNull();
  });
});
