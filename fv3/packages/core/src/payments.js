import { UserError } from './errors';
import crypto from 'crypto';

// ---------------------------------------------------------------------------
// Payments are deliberately isolated here. The marketplace never marks an order
// as paid by itself: only confirmMockPayment (dev) or a verified webhook can.
// ---------------------------------------------------------------------------

export function paymentMode() {
  const p = process.env.PAYMENT_PROVIDER || 'mock';
  if (p === 'mock') return process.env.NODE_ENV === 'production' ? 'disabled' : 'mock';
  return p; // "webhook"
}

// Returns the URL the buyer should be sent to in order to pay.
// To go live: call your gateway's API here (Paddle, Lemon Squeezy, 2Checkout, a local PK gateway...),
// pass order.id as metadata, and return the hosted checkout URL.
export async function createCheckoutSession(order) {
  const mode = paymentMode();
  if (mode === 'mock') return `/pay/${order.id}`;
  throw new UserError('Online payments are not configured yet. Please contact the site owner.');
}

// Gateway -> POST /api/webhooks/payment with header x-signature = hex(HMAC_SHA256(rawBody, secret)).
export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
