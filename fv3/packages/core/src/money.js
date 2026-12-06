import { CONFIG } from './config';

export function fmt(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((cents || 0) / 100);
}

// "49", "49.5", "49.99" -> cents. Returns null when invalid.
export function parseUsdToCents(input) {
  const s = String(input ?? '').trim();
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export function splitSale(priceCents, rate = CONFIG.commissionRate) {
  const feeCents = Math.round(priceCents * rate);
  return { feeCents, sellerShareCents: priceCents - feeCents };
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
