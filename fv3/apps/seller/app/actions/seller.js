'use server';

import crypto from 'crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@forgevault/core/db';
import { requireUser, requireApprovedSeller } from '@/lib/auth';
import { parseForm, productSchema, sellerApplicationSchema, payoutSchema, storeProfileSchema } from '@forgevault/core/validators';
import { parseUsdToCents } from '@forgevault/core/money';
import { requestPayout } from '@forgevault/core/ledger';
import { deleteFile } from '@forgevault/core/storage';
import { slugify } from '@forgevault/core/format';
import { notifySellerApplied } from '@forgevault/core/emails';
import { toMessage, UserError } from '@forgevault/core/errors';

export async function saveStoreProfile(_prev, formData) {
  const user = await requireApprovedSeller();
  const { data, error } = parseForm(storeProfileSchema, formData);
  if (error) return { error };
  try {
    await db.sellerProfile.update({
      where: { id: user.seller.id },
      data: { tagline: data.tagline || null, about: data.about || null, portfolioUrl: data.portfolioUrl, specialty: data.specialty },
    });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/');
  revalidatePath('/store');
  return { ok: 'Your store profile is saved. Changes are live on your public store page.' };
}

export async function resubmitApplication(_prev, formData) {
  const user = await requireUser();
  const s = user.seller;
  if (!s || !['CHANGES_REQUESTED', 'REJECTED'].includes(s.status)) return { error: 'Your application cannot be edited right now.' };
  const { data, error } = parseForm(sellerApplicationSchema, formData);
  if (error) return { error };
  try {
    const taken = await db.sellerProfile.findUnique({ where: { studioName: data.studioName } });
    if (taken && taken.id !== s.id) return { error: 'That studio name is already taken.' };
    await db.sellerProfile.update({ where: { id: s.id }, data: { ...data, status: 'PENDING', reviewNote: null } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  notifySellerApplied(user.id).catch(() => {});
  revalidatePath('/status');
  return { ok: 'Resubmitted. We will review it shortly.' };
}

async function ownedProduct(sellerId, productId) {
  const p = await db.product.findUnique({ where: { id: productId } });
  if (!p || p.sellerId !== sellerId) throw new UserError('Product not found.');
  return p;
}

// productId === 'new' creates a draft; otherwise updates the product.
export async function saveProduct(productId, _prev, formData) {
  const user = await requireApprovedSeller();
  const { data, error } = parseForm(productSchema, formData);
  if (error) return { error };

  let id = productId;
  try {
    const category = await db.category.findUnique({ where: { id: data.categoryId } });
    if (!category || !category.isActive) return { error: 'Please choose a category.' };

    const fields = {
      title: data.title, categoryId: data.categoryId, summary: data.summary, description: data.description,
      techSpecs: data.techSpecs, demoUrl: data.demoUrl || null, priceCents: data.price,
    };

    if (productId === 'new') {
      const slug = `${slugify(data.title)}-${crypto.randomBytes(3).toString('hex')}`;
      const created = await db.product.create({ data: { ...fields, slug, sellerId: user.seller.id } });
      id = created.id;
    } else {
      const p = await ownedProduct(user.seller.id, productId);
      // Any change to a live product sends it back to review. A suspended product stays suspended until the admin lifts it.
      const status = p.status === 'PUBLISHED' ? 'UNDER_REVIEW' : p.status === 'REJECTED' ? 'DRAFT' : p.status;
      await db.product.update({ where: { id: productId }, data: { ...fields, status } });
    }
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/products');
  if (productId === 'new') redirect(`/products/${id}`);
  return { ok: 'Saved.' };
}

export async function submitForReview(productId, _prev) {
  const user = await requireApprovedSeller();
  try {
    const p = await ownedProduct(user.seller.id, productId);
    if (!p.fileKey) return { error: 'Upload your product ZIP file before submitting.' };
    if (!['DRAFT', 'REJECTED'].includes(p.status)) return { error: 'This product cannot be submitted right now.' };
    await db.product.update({ where: { id: productId }, data: { status: 'UNDER_REVIEW', reviewNote: null } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/products');
  revalidatePath(`/products/${productId}`);
  return { ok: 'Submitted for review.' };
}

export async function unpublishProduct(productId, _prev) {
  const user = await requireApprovedSeller();
  try {
    const p = await ownedProduct(user.seller.id, productId);
    if (p.status !== 'PUBLISHED') return { error: 'Only live products can be hidden.' };
    await db.product.update({ where: { id: productId }, data: { status: 'DRAFT' } });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/products');
  revalidatePath(`/products/${productId}`);
  return { ok: 'Product is now hidden from the shop.' };
}

export async function deleteProduct(productId, _prev) {
  const user = await requireApprovedSeller();
  try {
    const p = await ownedProduct(user.seller.id, productId);
    if (await db.orderItem.count({ where: { productId } })) return { error: 'Products with sales cannot be deleted. Hide it instead.' };
    await db.product.delete({ where: { id: productId } });
    await deleteFile(p.fileKey);
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect('/products');
}

export async function requestPayoutAction(_prev, formData) {
  const user = await requireApprovedSeller();
  const { data, error } = parseForm(payoutSchema, formData);
  if (error) return { error };
  const amountCents = parseUsdToCents(data.amount);
  if (amountCents === null) return { error: 'Enter a valid amount, e.g. 75.50' };
  try {
    await requestPayout({ sellerId: user.seller.id, amountCents, method: data.method, accountDetail: data.accountDetail });
  } catch (e) {
    return { error: toMessage(e) };
  }
  revalidatePath('/wallet');
  return { ok: 'Payout requested. You will be notified once it is processed.' };
}
