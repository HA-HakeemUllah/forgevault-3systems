'use server';

import { redirect } from 'next/navigation';
import { createSession, destroySession } from '@/lib/auth';
import { authenticate } from '@forgevault/core/login';

export async function login(_prev, formData) {
  const result = await authenticate(formData, { role: 'ADMIN', app: 'ADMIN' });
  if (result.error) return { error: result.error };
  await createSession(result.user);
  redirect('/');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}
