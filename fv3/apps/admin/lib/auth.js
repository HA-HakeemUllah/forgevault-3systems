import { createAuth } from '@forgevault/core/auth';

// Admin: admins only, shorter sessions, strict same-site cookie.
export const { createSession, destroySession, getCurrentUser, requireUser } = createAuth({
  cookie: 'fv_admin', role: 'ADMIN', app: 'ADMIN', loginPath: '/login',
  maxAgeSec: 8 * 3600, sameSite: 'strict',
});
