import { db } from '@forgevault/core/db';
import { fulfillOrder } from '@forgevault/core/orders';
import { verifyWebhookSignature } from '@forgevault/core/payments';

export const runtime = 'nodejs';

// Expected JSON: { "orderId": "...", "status": "paid" | "failed", "reference": "gateway-txn-id", "amountCents": 4900 }
// Header: x-signature = hex(HMAC_SHA256(rawBody, PAYMENT_WEBHOOK_SECRET))
// If your gateway uses a different payload/signature format, translate it here.
export async function POST(request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-signature'))) {
    return new Response('Invalid signature', { status: 401 });
  }

  let evt;
  try {
    evt = JSON.parse(raw);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  const order = await db.order.findUnique({ where: { id: String(evt.orderId || '') } });
  if (!order) return new Response('Order not found', { status: 404 });

  if (evt.status === 'paid') {
    // Never trust the status alone: the amount paid must match what we asked for.
    if (Number(evt.amountCents) !== order.totalCents) return new Response('Amount mismatch', { status: 400 });
    await fulfillOrder(order.id, evt.reference ? String(evt.reference) : null);
  } else if (evt.status === 'failed') {
    await db.order.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: 'FAILED' } });
  }
  return Response.json({ ok: true });
}
