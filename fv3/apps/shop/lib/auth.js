import { createAuth } from '@forgevault/core/auth';

// Shop: buyers only.
export const { createSession, destroySession, getCurrentUser, requireUser } = createAuth({
  cookie: 'fv_shop', role: 'BUYER', app: 'SHOP', loginPath: '/login',
});
