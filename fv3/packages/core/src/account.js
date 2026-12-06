import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from './db';
import { UserError } from './errors';
import { sendPasswordResetMail } from './emails';
import { slugify } from './format';

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

async function assertEmailFree(email) {
  if (await db.user.findUnique({ where: { email } })) {
    throw new UserError('This email is already registered. Please use a different email or sign in.');
  }
}

export async function createAccount({ name, email, password, role }) {
  await assertEmailFree(email);
  try {
    return await db.user.create({ data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) } });
  } catch (e) {
    if (e.code === 'P2002') throw new UserError('This email is already registered.');
    throw e;
  }
}

export async function uniqueSellerSlug(studioName) {
  const base = slugify(studioName);
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? base : `${base}-${crypto.randomBytes(2).toString('hex')}`;
    if (!(await db.sellerProfile.findUnique({ where: { slug: candidate } }))) return candidate;
  }
  return `${base}-${crypto.randomBytes(4).toString('hex')}`;
}

export async function createSellerAccount({ name, email, password, studioName, portfolioUrl, specialty, country, pitch }) {
  await assertEmailFree(email);
  if (await db.sellerProfile.findUnique({ where: { studioName } })) {
    throw new UserError('That studio name is already taken. Please choose another.');
  }
  try {
    return await db.user.create({
      data: {
        name, email, role: 'SELLER', passwordHash: await bcrypt.hash(password, 12),
        seller: { create: { studioName, portfolioUrl, specialty, country, pitch, slug: await uniqueSellerSlug(studioName) } },
      },
    });
  } catch (e) {
    if (e.code === 'P2002') throw new UserError('This email or studio name is already registered.');
    throw e;
  }
}

// Silently does nothing for unknown emails or wrong role (no account enumeration).
export async function startPasswordReset({ email, role, baseUrl }) {
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.disabled || user.role !== role) return;
  const token = crypto.randomBytes(32).toString('hex');
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  await sendPasswordResetMail(email, `${baseUrl}/reset-password?token=${token}`);
}

export async function finishPasswordReset({ token, password, role }) {
  const rec = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(String(token || '')) }, include: { user: true } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date() || rec.user.role !== role) {
    throw new UserError('This reset link is invalid or has expired.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.$transaction([
    db.user.update({ where: { id: rec.userId }, data: { passwordHash } }),
    db.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
  ]);
}
