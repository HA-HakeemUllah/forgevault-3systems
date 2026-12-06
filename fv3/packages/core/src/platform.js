import { db } from './db';
import { getRules } from './settings';
import { UserError } from './errors';

// The platform's own earnings = the commission on every paid, not-refunded sale.
// Commission becomes "available" once the sale is past the refund-hold window, exactly like sellers' money.
export async function getPlatformBalances(client = db) {
  const { holdDays } = await getRules(client);
  const cutoff = new Date(Date.now() - holdDays * 24 * 3600 * 1000);
  const [all, mature, withdrawn] = await Promise.all([
    client.orderItem.aggregate({ where: { status: 'ACTIVE', order: { status: 'PAID' } }, _sum: { feeCents: true } }),
    client.orderItem.aggregate({ where: { status: 'ACTIVE', order: { status: 'PAID', paidAt: { lte: cutoff } } }, _sum: { feeCents: true } }),
    client.platformWithdrawal.aggregate({ _sum: { amountCents: true } }),
  ]);
  const earnedCents = all._sum.feeCents || 0;
  const maturedCents = mature._sum.feeCents || 0;
  const withdrawnCents = withdrawn._sum.amountCents || 0;
  return {
    earnedCents,
    withdrawnCents,
    availableCents: maturedCents - withdrawnCents, // past the refund window
    onHoldCents: earnedCents - maturedCents, // still inside the refund window
    remainingCents: earnedCents - withdrawnCents,
  };
}

// Bookkeeping for money the owner takes out of the gateway as their own share.
export async function recordPlatformWithdrawal({ adminId, amountCents, method, reference, note, allowHeld }) {
  if (!Number.isInteger(amountCents) || amountCents < 1) throw new UserError('Enter an amount greater than zero.');
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(7001)`; // one withdrawal at a time
    const b = await getPlatformBalances(tx);
    if (amountCents > b.remainingCents) {
      throw new UserError('That is more than the commission the platform has earned so far.');
    }
    if (amountCents > b.availableCents && !allowHeld) {
      throw new UserError('Part of this amount is still inside the refund window. Tick the box to confirm you accept that risk, or withdraw less.');
    }
    return tx.platformWithdrawal.create({ data: { adminId, amountCents, method, reference: reference || null, note: note || null } });
  });
}
