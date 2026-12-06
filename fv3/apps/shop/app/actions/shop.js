'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@forgevault/core/db';
import { getCurrentUser, requireUser } from '@/lib/auth';
import { createPendingOrder, fulfillOrder, recomputeRating } from '@forgevault/core/orders';
import { createCheckoutSession, paymentMode } from '@forgevault/core/payments';
import { parseForm, reviewSchema } from '@forgevault/core/validators';
import { toMessage } from '@forgevault/core/errors';

export async function startCheckout(_prev, formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  let ids;
  try {
    ids = JSON.parse(String(formData.get('ids') || '[]'));
    if (!Array.isArray(ids) || !ids.every((i) => typeof i === 'string')) throw new Error('bad');
  } catch {
    return { error: 'Invalid cart.' };
  }

  let url;
  try {
    // Prices always come from the database, never from the browser.
    const order = await createPendingOrder(user, ids);
    try {
      url = await createCheckoutSession(order);
    } catch (e) {
      await db.order.update({ where: { id: order.id }, data: { status: 'FAILED' } });
      throw e;
    }
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect(url);
}

// DEVELOPMENT ONLY: simulates a successful payment. Refuses to run unless PAYMENT_PROVIDER=mock outside production.
export async function confirmMockPayment(_prev, formData) {
  const user = await requireUser();
  if (paymentMode() !== 'mock') return { error: 'Test payments are disabled.' };
  const orderId = String(formData.get('orderId') || '');
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.buyerId !== user.id) return { error: 'Order not found.' };
  try {
    await fulfillOrder(order.id, `mock_${order.id}`);
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect('/account/orders?paid=1');
}

export async function submitReview(productId, _prev, formData) {
  const user = await requireUser();
  const { data, error } = parseForm(reviewSchema, formData);
  if (error) return { error };

  const owned = await db.orderItem.findFirst({
    where: { productId, status: 'ACTIVE', order: { buyerId: user.id, status: 'PAID' } },
  });
  if (!owned) return { error: 'Only buyers of this product can review it.' };

  try {
    await db.review.upsert({
      where: { productId_userId: { productId, userId: user.id } },
      update: { rating: data.rating, comment: data.comment },
      create: { productId, userId: user.id, rating: data.rating, comment: data.comment },
    });
    await recomputeRating(productId);
    const p = await db.product.findUnique({ where: { id: productId }, select: { slug: true } });
    if (p) revalidatePath(`/product/${p.slug}`);
  } catch (e) {
    return { error: toMessage(e) };
  }
  return { ok: 'Thanks for your review!' };
}
