import './globals.css';
import Link from 'next/link';
import { Bricolage_Grotesque, Manrope } from 'next/font/google';
import { CartProvider } from '@/components/CartProvider';
import Header from '@/components/Header';
import { CONFIG } from '@forgevault/core/config';
import Logo from '@forgevault/core/ui/Logo';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: { default: `${CONFIG.appName} — Digital assets at very low prices`, template: `%s · ${CONFIG.appName}` },
  description: 'Buy themes, plugins, UI kits and code templates from independent creators. Every product is inspected before it goes live.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="flex min-h-screen flex-col">
        <CartProvider>
          <Header />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
          <footer className="mt-10 bg-ink text-indigo-200">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
              <div className="space-y-3">
                <Logo tone="light" name={CONFIG.appName} />
                <p className="max-w-xs text-sm leading-relaxed text-indigo-300/80">Forged by independent creators, inspected by our team, priced so everyone can build.</p>
              </div>
              <div className="space-y-2 text-sm">
                <p className="font-display font-bold text-white">Shop</p>
                <Link href="/browse" className="block hover:text-white">Browse everything</Link>
                <Link href="/cart" className="block hover:text-white">Your cart</Link>
                <Link href="/account/orders" className="block hover:text-white">My downloads</Link>
              </div>
              <div className="space-y-2 text-sm">
                <p className="font-display font-bold text-white">Creators</p>
                <a href={`${CONFIG.sellerUrl}/register`} className="block hover:text-white">Open your store</a>
                <a href={`${CONFIG.sellerUrl}/login`} className="block hover:text-white">Creator sign in</a>
              </div>
              <div className="space-y-2 text-sm">
                <p className="font-display font-bold text-white">Legal</p>
                <Link href="/legal/terms" className="block hover:text-white">Terms of service</Link>
                <Link href="/legal/privacy" className="block hover:text-white">Privacy policy</Link>
                <Link href="/legal/refunds" className="block hover:text-white">Refund policy</Link>
              </div>
            </div>
            <p className="border-t border-white/10 py-5 text-center text-xs text-indigo-300/70">© {new Date().getFullYear()} {CONFIG.appName}. All rights reserved.</p>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
