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
  title: { default: `${CONFIG.appName} Creators`, template: `%s · ${CONFIG.appName} Creators` },
  description: 'Open your store and sell your digital products on ForgeVault.',
  robots: { index: false },
};

const NAV = [
  { href: '/', label: 'My store', icon: 'store' },
  { href: '/products', label: 'Products', icon: 'box' },
  { href: '/products/new', label: 'Launch a product', icon: 'upload' },
  { href: '/wallet', label: 'Wallet & payouts', icon: 'wallet' },
  { href: '/store', label: 'Store profile', icon: 'sliders' },
];

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();
  const approved = user?.seller?.status === 'APPROVED';
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen">
        <header className="sticky top-0 z-40 border-b border-mist-200/80 bg-white/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
            <Link href="/" aria-label="Creator home" className="flex items-center gap-3">
              <Logo name={CONFIG.appName} />
              <span className="badge bg-ember-100 text-ember-700 ring-1 ring-ember-200">Creators</span>
            </Link>
            <nav className="ml-auto flex items-center gap-2 text-sm font-semibold">
              <a href={CONFIG.shopUrl} className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-mist-700 hover:bg-mist-100 sm:flex"><Icon name="external" className="h-4 w-4" />Visit shop</a>
              {user ? (
                <>
                  <span className="hidden text-xs text-mist-500 md:block">{user.email}</span>
                  <form action={logout}><button className="btn-ghost btn-sm" type="submit"><Icon name="logout" className="h-4 w-4" />Sign out</button></form>
                </>
              ) : (
                <>
                  <Link href="/login" className="rounded-lg px-3 py-2 text-mist-700 hover:bg-mist-100">Sign in</Link>
                  <Link href="/register" className="btn-primary btn-sm">Open your store</Link>
                </>
              )}
            </nav>
          </div>
        </header>

        {approved ? (
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[230px_1fr]">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <SideNav items={NAV} variant="light" />
            </aside>
            <main className="min-w-0">{children}</main>
          </div>
        ) : (
          <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">{children}</main>
        )}
      </body>
    </html>
  );
}
