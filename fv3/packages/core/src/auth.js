import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from './db';
import { logAuthEvent } from './audit';

const DEV_SECRET = 'dev-only-secret-change-me-dev-only-secret-0000';

function secretKey() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set to a random string of 32+ characters in production.');
    }
    return new TextEncoder().encode(DEV_SECRET);
  }
  return new TextEncoder().encode(s);
}

// Each site creates its own auth with its OWN cookie name, role and audience, so a login on
// one site is never valid on another (even on localhost where cookies are shared across ports).
export function createAuth({ cookie, role, app, loginPath = '/login', maxAgeSec = 7 * 24 * 3600, sameSite = 'lax' }) {
  async function createSession(user) {
    const token = await new SignJWT({ uid: user.id })
      .setProtectedHeader({ alg: 'HS256' })
      .setAudience(app)
      .setIssuedAt()
      .setExpirationTime(`${maxAgeSec}s`)
      .sign(secretKey());
    cookies().set(cookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite,
      path: '/',
      maxAge: maxAgeSec,
    });
    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }).catch(() => {});
    await logAuthEvent({ userId: user.id, email: user.email, type: 'LOGIN', app });
  }

  // The role is always read from the database, never trusted from the token.
  const getCurrentUser = cache(async () => {
    const token = cookies().get(cookie)?.value;
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, secretKey(), { audience: app });
      const user = await db.user.findUnique({ where: { id: String(payload.uid) }, include: { seller: true } });
      if (!user || user.disabled || user.role !== role) return null;
      return user;
    } catch {
      return null;
    }
  });

  async function destroySession() {
    const user = await getCurrentUser();
    cookies().delete(cookie);
    if (user) await logAuthEvent({ userId: user.id, email: user.email, type: 'LOGOUT', app });
  }

  async function requireUser() {
    const user = await getCurrentUser();
    if (!user) redirect(loginPath);
    return user;
  }

  return { createSession, destroySession, getCurrentUser, requireUser };
}
