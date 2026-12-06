import './globals.css';
import Link from 'next/link';
import { Bricolage_Grotesque, Manrope } from 'next/font/google';
import { getCurrentUser } from '@/lib/auth';
import { logout } from '@/app/actions/auth';
import { CONFIG } from '@forgevault/core/config';
import Logo from '@forgevault/core/ui/Logo';
import Icon from '@forgevault/core/ui/Icon';
import SideNav from '@forgevault/core/ui/SideNav';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: { default: `${CONFIG.appName} Admin`, template: `%s · ${CONFIG.appName} Admin` },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: '/', label: 'Dashboard', icon: 'grid' },
  { href: '/sellers', label: 'Sellers', icon: 'users' },
  { href: '/products', label: 'Products', icon: 'box' },
  { href: '/buyers', label: 'Buyers', icon: 'user' },
  { href: '/orders', label: 'Orders & refunds', icon: 'cart' },
  { href: '/payouts', label: 'Seller payouts', icon: 'wallet' },
  { href: '/earnings', label: 'My earnings', icon: 'coins' },
  { href: '/categories', label: 'Categories', icon: 'tag' },
  { href: '/activity', label: 'Activity & emails', icon: 'activity' },
  { href: '/settings', label: 'Settings & security', icon: 'lock' },
];

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen">
        {user ? (
          <div className="lg:grid lg:grid-cols-[262px_1fr]">
            <aside className="bg-ink px-4 py-4 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:py-6">
              <div className="mb-3 flex items-center justify-between lg:mb-8 lg:px-2">
                <Link href="/" aria-label="Admin home"><Logo tone="light" name={CONFIG.appName} /></Link>
                <span className="badge bg-ember-400/15 text-ember-300 ring-1 ring-ember-400/30 lg:hidden">Admin</span>
              </div>
              <div className="lg:flex-1 lg:overflow-y-auto"><SideNav items={NAV} variant="dark" /></div>
              <div className="mt-3 hidden space-y-3 border-t border-white/10 pt-4 lg:block">
                <div className="px-2">
                  <span className="badge bg-ember-400/15 text-ember-300 ring-1 ring-ember-400/30">Admin</span>
                  <p className="mt-2 truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-indigo-300">{user.email}</p>
                </div>
                <form action={logout}><button className="side-link w-full" type="submit"><Icon name="logout" className="h-[18px] w-[18px]" />Sign out</button></form>
              </div>
            </aside>
            <main className="min-w-0 px-4 py-8 sm:px-8">
              {!user.totpEnabled && (
                <div className="alert-error mb-6 flex flex-wrap items-center justify-between gap-3">
                  <span><strong>Your admin login is not protected by 2-factor.</strong> If someone learns your password they control the whole marketplace.</span>
                  <Link href="/settings" className="btn-danger btn-sm">Turn on 2FA</Link>
                </div>
              )}
              {children}
            </main>
          </div>
        ) : (
          <main className="px-4 py-12">{children}</main>
        )}
      </body>
    </html>
  );
}
