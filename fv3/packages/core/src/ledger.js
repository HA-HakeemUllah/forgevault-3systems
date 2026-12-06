import { UserError } from './errors';
import { db } from './db';
import { getRules } from './settings';

// Balances are derived from the ledger, so nothing can drift out of sync.
// A sale credit simply "matures" when its availableAt passes: no cron job and no manual release.
export async function getBalances(client, sellerId) {
  const now = new Date();
  const [avail, pend, paid] = await Promise.all([
    client.ledgerEntry.aggregate({ where: { sellerId, availableAt: { lte: now } }, _sum: { amountCents: true } }),
    client.ledgerEntry.aggregate({ where: { sellerId, availableAt: { gt: now } }, _sum: { amountCents: true } }),
    client.payout.aggregate({ where: { sellerId, status: 'PAID' }, _sum: { amountCents: true } }),
  ]);
  return {
    availableCents: avail._sum.amountCents || 0,
    pendingCents: pend._sum.amountCents || 0,
    paidOutCents: paid._sum.amountCents || 0,
  };
}

export async function requestPayout({ sellerId, amountCents, method, accountDetail }) {
  const { payoutMinCents } = await getRules();
  if (!Number.isInteger(amountCents) || amountCents < Math.max(1, payoutMinCents)) {
    throw new UserError(payoutMinCents > 0 ? `Minimum payout is $${(payoutMinCents / 100).toFixed(2)}.` : 'Enter an amount greater than zero.');
  }
  return db.$transaction(async (tx) => {
    // Lock the seller row so two simultaneous requests cannot both spend the same balance.
    await tx.$queryRaw`SELECT id FROM "SellerProfile" WHERE id = ${sellerId} FOR UPDATE`;
    const { availableCents } = await getBalances(tx, sellerId);
    if (amountCents > availableCents) {
      throw new UserError('Requested amount is more than your available balance.');
    }
    const payout = await tx.payout.create({
      data: { sellerId, amountCents, method, accountDetail, status: 'REQUESTED' },
    });
    await tx.ledgerEntry.create({
      data: {
        sellerId,
        type: 'PAYOUT_DEBIT',
        amountCents: -amountCents,
        availableAt: new Date(),
        payoutId: payout.id,
        note: `Payout request via ${method}`,
      },
    });
    return payout;
  });
}

export async function markPayoutPaid(payoutId, reference, adminNote) {
  const res = await db.payout.updateMany({
    where: { id: payoutId, status: 'REQUESTED' },
    data: { status: 'PAID', reference: reference || null, adminNote: adminNote || null, processedAt: new Date() },
  });
  if (res.count === 0) throw new UserError('Payout was already processed.');
}

// Rejecting returns the money to the seller by writing a reversal entry.
export async function rejectPayout(payoutId, adminNote) {
  return db.$transaction(async (tx) => {
    const payout = await tx.payout.findUnique({ where: { id: payoutId } });
    if (!payout) throw new UserError('Payout not found.');
    const res = await tx.payout.updateMany({
      where: { id: payoutId, status: 'REQUESTED' },
      data: { status: 'REJECTED', adminNote: adminNote || null, processedAt: new Date() },
    });
    if (res.count === 0) throw new UserError('Payout was already processed.');
    await tx.ledgerEntry.create({
      data: {
        sellerId: payout.sellerId,
        type: 'PAYOUT_REVERSAL',
        amountCents: payout.amountCents,
        availableAt: new Date(),
        payoutId,
        note: 'Payout rejected — funds returned',
      },
    });
  });
}
