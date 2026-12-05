/** Naira formatting. Listings are priced in NGN; never format them as USD. */

const nairaFull = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const nairaCompact = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const isPositive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** ₦200,000 — or "Price on request" when there is no usable price. */
export function formatNaira(amount: number | null | undefined): string {
  return isPositive(amount) ? nairaFull.format(amount) : 'Price on request';
}

/** ₦200K, ₦1.5M — for tight spaces. */
export function formatNairaCompact(amount: number | null | undefined): string {
  return isPositive(amount) ? nairaCompact.format(amount) : '—';
}

/** "₦100/sq ft", or null when price or area is missing (avoids ₦Infinity). */
export function formatNairaPerSqft(price: number | null | undefined, sqft: number | null | undefined): string | null {
  if (!isPositive(price) || !isPositive(sqft)) return null;
  return `${nairaFull.format(Math.round(price / sqft))}/sq ft`;
}
