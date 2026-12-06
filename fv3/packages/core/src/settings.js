import { db } from './db';
import { CONFIG } from './config';

const KEYS = ['commissionRate', 'holdDays', 'payoutMinCents'];

// The marketplace rules. The admin can change them in the panel; .env values are only the starting defaults.
export async function getRules(client = db) {
  const rows = await client.setting.findMany({ where: { key: { in: KEYS } } });
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const rate = Number(m.commissionRate);
  const hold = Number(m.holdDays);
  const min = Number(m.payoutMinCents);
  return {
    commissionRate: m.commissionRate !== undefined && Number.isFinite(rate) && rate >= 0 && rate <= 0.9 ? rate : CONFIG.commissionRate,
    holdDays: m.holdDays !== undefined && Number.isInteger(hold) && hold >= 0 && hold <= 90 ? hold : CONFIG.holdDays,
    payoutMinCents: m.payoutMinCents !== undefined && Number.isInteger(min) && min >= 0 ? min : CONFIG.payoutMinCents,
  };
}

export async function saveRules({ commissionRate, holdDays, payoutMinCents }) {
  const entries = { commissionRate: String(commissionRate), holdDays: String(holdDays), payoutMinCents: String(payoutMinCents) };
  for (const [key, value] of Object.entries(entries)) {
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
}

export async function getDefaultCommission(client = db) {
  return (await getRules(client)).commissionRate;
}

// A seller's own rate (set by the admin) wins over the default.
export async function commissionForSeller(seller, client = db) {
  return seller?.commissionRate ?? (await getDefaultCommission(client));
}
