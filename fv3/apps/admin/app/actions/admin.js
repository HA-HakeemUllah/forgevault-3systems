'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { markPayoutPaid, rejectPayout } from '@forgevault/core/ledger';
import { refundItem } from '@forgevault/core/orders';
import { saveRules } from '@forgevault/core/settings';
import { recordPlatformWithdrawal } from '@forgevault/core/platform';
import { notifySellerDecision, notifyProductDecision, sendTestEmail, mailNote } from '@forgevault/core/emails';
import { generateSecret, verifyTotp } from '@forgevault/core/totp';
import { slugify } from '@forgevault/core/format';
import { parseUsdToCents } from '@forgevault/core/money';
import { toMessage } from '@forgevault/core/errors';

const s = (fd, k) => String(fd.get(k) || '').trim();

// ---------------- sellers ----------------
const SELLER_DECISIONS = ['APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'SUSPENDED'];
const NOTE_REQUIRED = ['CHANGES_REQUESTED', 'REJECTED', 'SUSPENDED'];

export async function decideSeller(_prev, formData) {
  const admin = await requireUser();
  const sellerId = s(formData, 'sellerId');
  const decision = s(formData, 'decision');
  const note = s(formData, 'note') || null;
  if (!SELLER_DECISIONS.includes(decision)) return { error: 'Invalid decision.' };
  if (NOTE_REQUIRED.includes(decision) && !note) return { error: 'Please write a reason — it is emailed to the seller.' };
  let mail;
  try {
    await db.sellerProfile.update({
      where: { id: sellerId },
      data: { status: decision, reviewNote: note, ...(decision === 'APPROVED' ? { approvedAt: new Date() } : {}) },
    });
    mail = await notifySellerDecision(sellerId, decision, note, admin);
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/sellers');
  revalidatePath(`/sellers/${sellerId}`);
  return { ok: `Seller marked ${decision.replace('_', ' ').toLowerCase()}. ${mailNote(mail?.seller, 'the seller')} ${mail?.admin ? `Copy to you: ${mail.admin.status === 'SENT' ? 'sent.' : mail.admin.status === 'LOGGED' ? 'not sent (no SMTP).' : 'failed.'}` : ''}` };
}

export async function setSellerCommission(_prev, formData) {
  await requireUser();
  const sellerId = s(formData, 'sellerId');
  const raw = s(formData, 'percent');
  let rate = null; // empty = use the platform default
  if (raw !== '') {
    const pct = Number(raw);
    if (!Number.isFinite(pct) || pct < 0 || pct > 90) return { error: 'Enter a percentage between 0 and 90 (or leave empty for the default).' };
    rate = Math.round(pct * 100) / 10000;
  }
  try {
    await db.sellerProfile.update({ where: { id: sellerId }, data: { commissionRate: rate } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath(`/sellers/${sellerId}`);
  return { ok: rate === null ? 'Seller now uses the default commission.' : 'Commission updated. It applies to future sales only.' };
}

export async function saveRulesAction(_prev, formData) {
  await requireUser();
  const pct = Number(s(formData, 'percent'));
  const holdDays = Number(s(formData, 'holdDays'));
  const minUsd = s(formData, 'minPayout') === '' ? 0 : parseUsdToCents(s(formData, 'minPayout'));
  if (!Number.isFinite(pct) || pct < 0 || pct > 90) return { error: 'Commission must be between 0 and 90 percent.' };
  if (!Number.isInteger(holdDays) || holdDays < 0 || holdDays > 90) return { error: 'Hold days must be a whole number from 0 to 90.' };
  if (minUsd === null) return { error: 'Minimum payout must be an amount like 10 or 0 for no minimum.' };
  try {
    await saveRules({ commissionRate: Math.round(pct * 100) / 10000, holdDays, payoutMinCents: typeof minUsd === 'number' ? minUsd : 0 });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/settings');
  return { ok: 'Rules saved. They apply to future sales and payout requests.' };
}

export async function sendTestEmailAction() {
  const admin = await requireUser();
  const r = await sendTestEmail(admin.email);
  return r.status === 'SENT' ? { ok: `Test email sent to ${admin.email}. Check your inbox (and spam folder).` } : { error: mailNote(r) };
}

// ---------------- platform earnings (the owner's own share) ----------------
export async function recordWithdrawal(_prev, formData) {
  const admin = await requireUser();
  const amountCents = parseUsdToCents(s(formData, 'amount'));
  if (amountCents === null) return { error: 'Enter a valid amount, e.g. 120.50' };
  try {
    await recordPlatformWithdrawal({
      adminId: admin.id, amountCents,
      method: s(formData, 'method') || 'Other', reference: s(formData, 'reference'), note: s(formData, 'note'),
      allowHeld: s(formData, 'allowHeld') === 'on',
    });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/earnings');
  return { ok: 'Withdrawal recorded.' };
}

// ---------------- products ----------------
const PRODUCT_RULES = {
  PUBLISHED: { from: ['UNDER_REVIEW', 'SUSPENDED'], note: false },
  REJECTED: { from: ['UNDER_REVIEW'], note: true },
  SUSPENDED: { from: ['PUBLISHED', 'UNDER_REVIEW'], note: true },
};

export async function reviewProduct(_prev, formData) {
  const admin = await requireUser();
  const productId = s(formData, 'productId');
  const decision = s(formData, 'decision');
  const note = s(formData, 'note') || null;
  const rule = PRODUCT_RULES[decision];
  if (!rule) return { error: 'Invalid decision.' };
  if (rule.note && !note) return { error: 'Please write a reason — it is emailed to the seller.' };
  let mail;
  try {
    const p = await db.product.findUnique({ where: { id: productId } });
    if (!p) return { error: 'Product not found.' };
    if (!rule.from.includes(p.status)) return { error: `A ${p.status.replace('_', ' ').toLowerCase()} product cannot be set to ${decision.toLowerCase()}.` };
    if (decision === 'PUBLISHED' && !p.fileKey) return { error: 'This product has no file uploaded.' };
    await db.product.update({
      where: { id: productId },
      data: { status: decision, reviewNote: note, ...(decision === 'PUBLISHED' ? { publishedAt: p.publishedAt || new Date() } : {}) },
    });
    mail = await notifyProductDecision(productId, decision, note, admin);
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/products');
  revalidatePath(`/products/${productId}`);
  return { ok: `Product ${decision.toLowerCase()}. ${mailNote(mail?.seller, 'the seller')} ${mail?.admin ? `Copy to you: ${mail.admin.status === 'SENT' ? 'sent.' : mail.admin.status === 'LOGGED' ? 'not sent (no SMTP).' : 'failed.'}` : ''}` };
}

// ---------------- money ----------------
export async function processPayout(_prev, formData) {
  await requireUser();
  const payoutId = s(formData, 'payoutId');
  const decision = s(formData, 'decision');
  try {
    if (decision === 'PAID') await markPayoutPaid(payoutId, s(formData, 'reference'), s(formData, 'note'));
    else if (decision === 'REJECTED') await rejectPayout(payoutId, s(formData, 'note'));
    else return { error: 'Invalid decision.' };
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/payouts');
  return { ok: decision === 'PAID' ? 'Marked as paid.' : 'Rejected and funds returned to the seller.' };
}

export async function refundOrderItem(_prev, formData) {
  await requireUser();
  try {
    await refundItem(s(formData, 'itemId'));
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/orders');
  return { ok: 'Item refunded. Remember to return the money to the buyer in your payment gateway.' };
}

// ---------------- categories ----------------
export async function createCategory(_prev, formData) {
  await requireUser();
  const name = s(formData, 'name');
  if (name.length < 2 || name.length > 40) return { error: 'Category name must be 2–40 characters.' };
  try {
    await db.category.create({ data: { name, slug: slugify(name) } });
  } catch (e) {
    return { error: e.code === 'P2002' ? 'A category with this name already exists.' : toMessage(e) };
  }
  revalidatePath('/categories');
  return { ok: 'Category added.' };
}

export async function renameCategory(_prev, formData) {
  await requireUser();
  const name = s(formData, 'name');
  if (name.length < 2 || name.length > 40) return { error: 'Category name must be 2–40 characters.' };
  try {
    await db.category.update({ where: { id: s(formData, 'id') }, data: { name, slug: slugify(name) } });
  } catch (e) {
    return { error: e.code === 'P2002' ? 'A category with this name already exists.' : toMessage(e) };
  }
  revalidatePath('/categories');
  return { ok: 'Renamed.' };
}

export async function toggleCategory(_prev, formData) {
  await requireUser();
  try {
    await db.category.update({ where: { id: s(formData, 'id') }, data: { isActive: s(formData, 'active') === 'true' } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/categories');
  return { ok: 'Updated. Products in a deactivated category are hidden from the shop.' };
}

export async function deleteCategory(_prev, formData) {
  await requireUser();
  const id = s(formData, 'id');
  try {
    if (await db.product.count({ where: { categoryId: id } })) return { error: 'This category still has products. Deactivate it instead.' };
    await db.category.delete({ where: { id } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/categories');
  return { ok: 'Deleted.' };
}

// ---------------- users ----------------
export async function setUserDisabled(_prev, formData) {
  const admin = await requireUser();
  const userId = s(formData, 'userId');
  if (userId === admin.id) return { error: 'You cannot disable your own account.' };
  try {
    const target = await db.user.findUnique({ where: { id: userId } });
    if (!target || target.role === 'ADMIN') return { error: 'Admin accounts cannot be changed here.' };
    await db.user.update({ where: { id: userId }, data: { disabled: s(formData, 'disabled') === 'true' } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/buyers');
  return { ok: 'Updated.' };
}

// ---------------- two-factor login for the admin ----------------
export async function startTotp() {
  const admin = await requireUser();
  if (admin.totpEnabled) return { error: '2FA is already enabled.' };
  await db.user.update({ where: { id: admin.id }, data: { totpSecret: generateSecret() } });
  revalidatePath('/settings');
  return { ok: 'Secret created. Add it to your authenticator app, then confirm with a code below.' };
}

export async function confirmTotp(_prev, formData) {
  const admin = await requireUser();
  if (!admin.totpSecret) return { error: 'Start the setup first.' };
  const step = verifyTotp(admin.totpSecret, s(formData, 'code'));
  if (step === null) return { error: 'That code is not correct. Check the time on your phone and try again.' };
  await db.user.update({ where: { id: admin.id }, data: { totpEnabled: true, totpLastStep: step } });
  revalidatePath('/settings');
  return { ok: '2FA is now ON. You will need a code every time you sign in.' };
}

export async function disableTotp(_prev, formData) {
  const admin = await requireUser();
  if (!(await bcrypt.compare(String(formData.get('password') || ''), admin.passwordHash))) return { error: 'Incorrect password.' };
  const step = verifyTotp(admin.totpSecret || '', s(formData, 'code'), { lastStep: admin.totpLastStep });
  if (admin.totpEnabled && step === null) return { error: 'Incorrect authenticator code.' };
  await db.user.update({ where: { id: admin.id }, data: { totpEnabled: false, totpSecret: null, totpLastStep: null } });
  revalidatePath('/settings');
  return { ok: '2FA has been turned off.' };
}
