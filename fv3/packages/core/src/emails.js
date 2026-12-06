import { db } from './db';
import { CONFIG } from './config';
import { fmt } from './money';
import { sendMail } from './mailer';

const sign = `\n\n— The ${CONFIG.appName} team`;
const first = (name) => String(name || '').split(' ')[0] || 'there';

// One line for the admin screen, so a missing email is never a mystery.
export function mailNote(r, who = 'the recipient') {
  if (!r) return '';
  if (r.status === 'SENT') return `Email sent to ${who}.`;
  if (r.status === 'LOGGED') return 'Email NOT delivered: SMTP is not set up yet (the text was only printed in the terminal and saved in Activity log).';
  return `Email FAILED: ${r.error || 'unknown error'} (see Activity log).`;
}

async function adminRecipients(extra = []) {
  const list = new Set(extra.filter(Boolean));
  if (process.env.ADMIN_NOTIFY_EMAIL) list.add(process.env.ADMIN_NOTIFY_EMAIL);
  if (list.size === 0) {
    const admins = await db.user.findMany({ where: { role: 'ADMIN', disabled: false }, select: { email: true } });
    admins.forEach((a) => list.add(a.email));
  }
  return [...list];
}

export async function notifyWelcome(user) {
  return sendMail({
    to: user.email, kind: 'welcome',
    subject: `Welcome to ${CONFIG.appName}`,
    text: `Hi ${first(user.name)},\n\nYour account is ready. Discover themes, plugins and templates at very low prices:\n${CONFIG.shopUrl}/browse${sign}`,
  });
}

export async function notifySellerApplied(userId) {
  const user = await db.user.findUnique({ where: { id: userId }, include: { seller: true } });
  if (!user?.seller) return;
  await sendMail({
    to: user.email, kind: 'seller-applied',
    subject: 'We received your seller application',
    text: `Hi ${first(user.name)},\n\nThanks for applying to sell on ${CONFIG.appName}. Your application for "${user.seller.studioName}" is now with our team. We will email you as soon as there is a decision.\n\nTrack your status: ${CONFIG.sellerUrl}/status${sign}`,
  });
  for (const to of await adminRecipients()) {
    await sendMail({
      to, kind: 'admin-alert',
      subject: `New seller application: ${user.seller.studioName}`,
      text: `${user.name} (${user.email}) applied to sell: ${user.seller.specialty}, ${user.seller.country}.\n\nReview it: ${CONFIG.adminUrl}/sellers/${user.seller.id}`,
    });
  }
}

const SELLER_COPY = {
  APPROVED: { verb: 'approved', fn: (n) => ({ subject: 'Your seller account is approved 🎉', body: `Great news — your seller account has been approved. You can now launch products and start selling:\n${CONFIG.sellerUrl}${n ? `\n\nNote from our team: ${n}` : ''}` }) },
  CHANGES_REQUESTED: { verb: 'asked for changes on', fn: (n) => ({ subject: 'Changes needed on your seller application', body: `Before we can approve your account we need a few changes:\n\n${n}\n\nPlease update your details and resubmit:\n${CONFIG.sellerUrl}/status` }) },
  REJECTED: { verb: 'rejected', fn: (n) => ({ subject: 'Update on your seller application', body: `Unfortunately we could not approve your application.\n\nReason: ${n}\n\nYou are welcome to apply again with updated details:\n${CONFIG.sellerUrl}/status` }) },
  SUSPENDED: { verb: 'suspended', fn: (n) => ({ subject: 'Your seller account has been suspended', body: `Your seller account has been suspended and your products are hidden from the shop.\n\nReason: ${n}\n\nIf you believe this is a mistake, please reply to this email.` }) },
};

// Emails the seller AND sends the acting admin a record of what they just did.
// Returns { seller, admin } results so the admin screen can say exactly what happened.
export async function notifySellerDecision(sellerId, status, note, admin) {
  const s = await db.sellerProfile.findUnique({ where: { id: sellerId }, include: { user: true } });
  const copy = SELLER_COPY[status];
  if (!s || !copy) return null;
  const { subject, body } = copy.fn(note || '');
  const seller = await sendMail({ to: s.user.email, kind: `seller-${status.toLowerCase()}`, subject, text: `Hi ${first(s.user.name)},\n\n${body}${sign}` });

  const recipients = await adminRecipients([admin?.email]);
  let adminResult = null;
  for (const to of recipients) {
    const r = await sendMail({
      to, kind: 'admin-copy',
      subject: `You ${copy.verb} seller "${s.studioName}"`,
      text: `You${admin?.email ? ` (${admin.email})` : ''} ${copy.verb} the seller "${s.studioName}" — ${s.user.name} <${s.user.email}>.\n\n${note ? `Reason you gave: ${note}\n\n` : ''}Email to the seller: ${seller.status}.\nOpen: ${CONFIG.adminUrl}/sellers/${s.id}`,
    });
    if (to === admin?.email || !adminResult) adminResult = r;
  }
  return { seller, admin: adminResult };
}

const PRODUCT_COPY = {
  PUBLISHED: { verb: 'approved', fn: (p) => ({ subject: `Your product "${p.title}" is live`, body: `Your product "${p.title}" has been approved and is now live in the shop:\n${CONFIG.shopUrl}/product/${p.slug}` }) },
  REJECTED: { verb: 'rejected', fn: (p, n) => ({ subject: `"${p.title}" needs changes`, body: `We could not approve "${p.title}" yet.\n\nReason: ${n}\n\nFix the issues and submit it again:\n${CONFIG.sellerUrl}/products/${p.id}` }) },
  SUSPENDED: { verb: 'suspended', fn: (p, n) => ({ subject: `"${p.title}" has been suspended`, body: `Your product "${p.title}" has been suspended and removed from the shop.\n\nReason: ${n}\n\nPlease review it in your dashboard:\n${CONFIG.sellerUrl}/products/${p.id}` }) },
};

export async function notifyProductDecision(productId, status, note, admin) {
  const p = await db.product.findUnique({ where: { id: productId }, include: { seller: { include: { user: true } } } });
  const copy = PRODUCT_COPY[status];
  if (!p || !copy) return null;
  const { subject, body } = copy.fn(p, note || '');
  const seller = await sendMail({ to: p.seller.user.email, kind: `product-${status.toLowerCase()}`, subject, text: `Hi ${first(p.seller.user.name)},\n\n${body}${sign}` });

  const recipients = await adminRecipients([admin?.email]);
  let adminResult = null;
  for (const to of recipients) {
    const r = await sendMail({
      to, kind: 'admin-copy',
      subject: `You ${copy.verb} the product "${p.title}"`,
      text: `You${admin?.email ? ` (${admin.email})` : ''} ${copy.verb} the product "${p.title}" by ${p.seller.studioName} (${p.seller.user.email}).\n\n${note ? `Reason you gave: ${note}\n\n` : ''}Email to the seller: ${seller.status}.\nOpen: ${CONFIG.adminUrl}/products/${p.id}`,
    });
    if (to === admin?.email || !adminResult) adminResult = r;
  }
  return { seller, admin: adminResult };
}

// Default message sent to every buyer after a successful payment.
export async function notifyPurchase(orderId) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { buyer: true, items: { include: { product: true } } } });
  if (!o) return;
  const lines = o.items.map((i) => `  • ${i.product.title} — ${fmt(i.priceCents)}`).join('\n');
  await sendMail({
    to: o.buyer.email, kind: 'purchase',
    subject: `Your ${CONFIG.appName} purchase (${o.receiptNo})`,
    text: `Hi ${first(o.buyer.name)},\n\nThank you! You just bought these items from ${CONFIG.appName} at a very low cost:\n\n${lines}\n\nTotal: ${fmt(o.totalCents)}\nReceipt: ${o.receiptNo}\n\nDownload your files any time:\n${CONFIG.shopUrl}/account/orders\n\nWant to buy more quality assets at the same low prices? Browse the shop:\n${CONFIG.shopUrl}/browse${sign}`,
  });
}

export async function sendPasswordResetMail(email, link) {
  await sendMail({
    to: email, kind: 'password-reset',
    subject: `Reset your ${CONFIG.appName} password`,
    text: `Use this link within 1 hour to choose a new password:\n${link}\n\nIf you did not ask for this, you can ignore this email.${sign}`,
  });
}

export async function sendTestEmail(to) {
  return sendMail({
    to, kind: 'test',
    subject: `${CONFIG.appName}: test email`,
    text: `If you can read this, your email settings work.\n\nSellers, buyers and admins will now receive their notifications.${sign}`,
  });
}
