import { redirect } from 'next/navigation';
import { createAuth } from '@forgevault/core/auth';

// Seller portal: seller accounts only.
export const { createSession, destroySession, getCurrentUser, requireUser } = createAuth({
  cookie: 'fv_seller', role: 'SELLER', app: 'SELLER', loginPath: '/login',
});

// Pages that need an approved seller. Everyone else is sent to the status page.
export async function requireApprovedSeller() {
  const user = await requireUser();
  if (!user.seller || user.seller.status !== 'APPROVED') redirect('/status');
  return user;
}
