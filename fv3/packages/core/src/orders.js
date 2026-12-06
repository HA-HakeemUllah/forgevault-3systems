import { UserError } from './errors';
import crypto from 'crypto';
import { db } from './db';
import { CONFIG } from './config';
import { addDays, splitSale } from './money';
import { getDefaultCommission, getRules } from './settings';
import { notifyPurchase } from './emails';

const rand = (n) => crypto.randomBytes(n).toString('hex').toUpperCase();

export async function createPendingOrder(buyer, productIds) {
  const ids = [...new Set(productIds)].slice(0, 30);
  if (ids.length === 0) throw new UserError('Your cart is empty.');

  const products = await db.product.findMany({
    where: { id: { in: ids }, status: 'PUBLISHED', seller: { status: 'APPROVED' }, category: { isActive: true } },
    include: { seller: true },
  });
  const buyable = products.filter((p) => p.sellerId !== buyer.seller?.id);
  if (buyable.length === 0) throw new UserError('None of these items are available to purchase.');

  const defaultRate = await getDefaultCommission();
  const totalCents = buyable.reduce((s, p) => s + p.priceCents, 0);
  return db.order.create({
    data: {
      receiptNo: `FV-${Date.now().toString(36).toUpperCase()}-${rand(2)}`,
      buyerId: buyer.id,
      totalCents,
      items: {
        create: buyable.map((p) => {
          const rate = p.seller.commissionRate ?? defaultRate;
          return {
            productId: p.id,
            sellerId: p.sellerId,
            priceCents: p.priceCents,
            commissionRate: rate,
            ...splitSale(p.priceCents, rate),
            licenseKey: `${rand(3)}-${rand(3)}-${rand(3)}-${rand(3)}`,
          };
        }),
      },
    },
  });
}

// Idempotent: calling it twice for the same order (e.g. a repeated webhook) only credits once.
export async function fulfillOrder(orderId, paymentRef) {
  const fulfilled = await db.$transaction(async (tx) => {
    const res = await tx.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'PAID', paidAt: new Date(), paymentRef: paymentRef || null },
    });
    if (res.count === 0) return false;

    const items = await tx.orderItem.findMany({ where: { orderId } });
    const { holdDays } = await getRules(tx);
    const availableAt = addDays(new Date(), holdDays);
    for (const it of items) {
      await tx.ledgerEntry.create({
        data: {
          sellerId: it.sellerId,
          type: 'SALE_CREDIT',
          amountCents: it.sellerShareCents,
          availableAt,
          orderItemId: it.id,
          note: 'Sale',
        },
      });
      await tx.product.update({ where: { id: it.productId }, data: { salesCount: { increment: 1 } } });
    }
    return true;
  });
  if (fulfilled) await notifyPurchase(orderId).catch((e) => console.error('[mail] purchase notice failed', e));
  return fulfilled;
}

// Takes the seller's share back and revokes the buyer's download.
// The buyer's actual money must be returned through your payment gateway.
export async function refundItem(itemId) {
  return db.$transaction(async (tx) => {
    const item = await tx.orderItem.findUnique({
      where: { id: itemId },
      include: { order: true, ledger: { where: { type: 'SALE_CREDIT' } } },
    });
    if (!item || item.order.status !== 'PAID') throw new UserError('This item cannot be refunded.');

    const res = await tx.orderItem.updateMany({
      where: { id: itemId, status: 'ACTIVE' },
      data: { status: 'REFUNDED', refundedAt: new Date() },
    });
    if (res.count === 0) throw new UserError('This item was already refunded.');

    // If the sale is still on hold, the debit matures together with the credit so they cancel out.
    const now = new Date();
    const credit = item.ledger[0];
    const availableAt = credit && credit.availableAt > now ? credit.availableAt : now;

    await tx.ledgerEntry.create({
      data: {
        sellerId: item.sellerId,
        type: 'REFUND_DEBIT',
        amountCents: -item.sellerShareCents,
        availableAt,
        orderItemId: itemId,
        note: 'Refund',
      },
    });
    await tx.product.update({ where: { id: item.productId }, data: { salesCount: { decrement: 1 } } });
  });
}

export async function recomputeRating(productId) {
  const agg = await db.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  await db.product.update({
    where: { id: productId },
    data: { ratingAvg: agg._avg.rating || 0, ratingCount: agg._count },
  });
}
