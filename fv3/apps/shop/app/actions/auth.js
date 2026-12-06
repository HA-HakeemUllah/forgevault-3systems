'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createSession, destroySession } from '@/lib/auth';
import { parseForm, registerSchema } from '@forgevault/core/validators';
import { createAccount, startPasswordReset, finishPasswordReset } from '@forgevault/core/account';
import { authenticate } from '@forgevault/core/login';
import { rateLimit, clientIp } from '@forgevault/core/ratelimit';
import { notifyWelcome } from '@forgevault/core/emails';
import { CONFIG } from '@forgevault/core/config';
import { toMessage } from '@forgevault/core/errors';

export async function register(_prev, formData) {
  if (!rateLimit(`register:${clientIp()}`, 5, 60 * 60 * 1000)) return { error: 'Too many attempts. Please try again later.' };
  const { data, error } = parseForm(registerSchema, formData);
  if (error) return { error };

  let user;
  try {
    user = await createAccount({ ...data, role: 'BUYER' });
  } catch (e) {
    return { error: toMessage(e) };
  }
  notifyWelcome(user).catch(() => {});
  await createSession(user);
  redirect('/');
}

export async function login(_prev, formData) {
  const result = await authenticate(formData, { role: 'BUYER', app: 'SHOP' });
  if (result.error) return { error: result.error };
  await createSession(result.user);
  redirect('/');
}

export async function logout() {
  await destroySession();
  redirect('/');
}

export async function requestPasswordReset(_prev, formData) {
  if (!rateLimit(`reset:${clientIp()}`, 5, 60 * 60 * 1000)) return { error: 'Too many requests. Please try again later.' };
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (z.string().email().safeParse(email).success) {
    try {
      await startPasswordReset({ email, role: 'BUYER', baseUrl: CONFIG.shopUrl });
    } catch (e) {
      console.error(e);
    }
  }
  return { ok: 'If that email is registered, a reset link has been sent.' };
}

export async function resetPassword(_prev, formData) {
  const password = String(formData.get('password') || '');
  if (password.length < 8 || password.length > 72) return { error: 'Password must be 8–72 characters.' };
  try {
    await finishPasswordReset({ token: formData.get('token'), password, role: 'BUYER' });
  } catch (e) {
    return { error: toMessage(e) };
  }
  redirect('/login?reset=1');
}
