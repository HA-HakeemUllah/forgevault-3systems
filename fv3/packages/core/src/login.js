import bcrypt from 'bcryptjs';
import { db } from './db';
import { loginSchema } from './validators';
import { rateLimit, clientIp } from './ratelimit';
import { logAuthEvent } from './audit';
import { verifyTotp } from './totp';

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const GENERIC = 'Incorrect email or password.';

// Shared login check for all three sites. Returns { user } or { error }.
// A person who has the wrong ROLE for this site gets the same generic error as a wrong password.
export async function authenticate(formData, { role, app }) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: 'Please enter a valid email and password.' };
  const { email, password } = parsed.data;

  const ip = clientIp();
  if (!rateLimit(`login-ip:${app}:${ip}`, 40, 15 * 60 * 1000) || !rateLimit(`login:${app}:${ip}:${email}`, 8, 15 * 60 * 1000)) {
    return { error: 'Too many login attempts. Try again in 15 minutes.' };
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH); // always run bcrypt (timing)
  if (!user || !ok || user.disabled || user.role !== role) {
    await logAuthEvent({ userId: user?.id ?? null, email, type: 'LOGIN_FAILED', app });
    return { error: GENERIC };
  }

  if (user.totpEnabled && user.totpSecret) {
    const code = String(formData.get('code') || '');
    if (!code.trim()) return { error: 'Enter the 6-digit code from your authenticator app.', needCode: true };
    const step = verifyTotp(user.totpSecret, code, { lastStep: user.totpLastStep });
    if (step === null) {
      await logAuthEvent({ userId: user.id, email, type: 'LOGIN_FAILED', app });
      return { error: 'Invalid or expired authenticator code.', needCode: true };
    }
    await db.user.update({ where: { id: user.id }, data: { totpLastStep: step } }); // a code can be used only once
  }
  return { user };
}
