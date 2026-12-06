import { headers } from 'next/headers';
import { db } from './db';

export async function logAuthEvent({ userId = null, email = null, type, app }) {
  try {
    const h = headers();
    const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
    await db.authEvent.create({
      data: { userId, email, type, app, ip, userAgent: (h.get('user-agent') || '').slice(0, 200) || null },
    });
  } catch (e) {
    console.error('[audit] could not record event', e.message);
  }
}
