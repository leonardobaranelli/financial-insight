/** Half-up interest in whole pesos. Rate is basis points per day (200 = 2%). */
export function interestPesos(principal: number, dailyRateBps: number, days: number): number {
  if (principal <= 0 || dailyRateBps <= 0 || days <= 0) return 0;

  const numerator = BigInt(principal) * BigInt(dailyRateBps) * BigInt(days);
  const denominator = 10_000n;
  return Number((numerator + denominator / 2n) / denominator);
}

export function splitEven(totalPesos: number): { shareA: number; shareB: number } {
  const cents = BigInt(totalPesos) * 100n;
  const shareA = cents / 2n;
  const shareB = cents - shareA;
  return { shareA: Number(shareA) / 100, shareB: Number(shareB) / 100 };
}

/**
 * Accepts whole pesos, with or without es-AR thousand separators.
 * "50.000" and "50000" are both fifty thousand.
 */
export function parsePesos(input: string, options?: { allowZero?: boolean }): number | null {
  const cleaned = input.trim().replace(/\s/g, '').replace(/^\$/, '');
  if (!cleaned) return null;
  if (!/^\d{1,3}(\.\d{3})+$/.test(cleaned) && !/^\d+$/.test(cleaned)) return null;

  const value = Number(cleaned.replace(/\./g, ''));
  const min = options?.allowZero ? 0 : 1;
  if (!Number.isSafeInteger(value) || value < min || value > 2_000_000_000) return null;
  return value;
}
