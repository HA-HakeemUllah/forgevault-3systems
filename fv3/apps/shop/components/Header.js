import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { logout } from '@/app/actions/auth';
import { CONFIG } from '@forgevault/core/config';
import Logo from '@forgevault/core/ui/Logo';
import Icon from '@forgevault/core/ui/Icon';
import { CartLink } from './CartWidgets';

export default async function Header() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-mist-200/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label={`${CONFIG.appName} home`}><Logo name={CONFIG.appName} /></Link>

        <form action="/browse" className="relative order-last w-full sm:order-none sm:ml-2 sm:w-auto sm:flex-1 sm:max-w-md">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mist-400" />
          <input name="q" placeholder="Search themes, plugins, UI kits…" className="input rounded-full !pl-10" aria-label="Search the shop" />
        </form>

        <nav className="ml-auto flex items-center gap-2 text-sm font-semibold">
          <Link href="/browse" className="hidden rounded-lg px-3 py-2 text-mist-700 hover:bg-mist-100 sm:block">Browse</Link>
          <a href={CONFIG.sellerUrl} className="hidden rounded-lg px-3 py-2 text-mist-700 hover:bg-mist-100 md:block">Sell with us</a>
          <CartLink />
          {user ? (
            <>
              <Link href="/account/orders" className="btn-ghost btn-sm"><Icon name="download" className="h-4 w-4" /><span className="hidden sm:inline">My downloads</span></Link>
              <form action={logout}><button className="btn-ghost btn-sm" type="submit" aria-label="Sign out"><Icon name="logout" className="h-4 w-4" /></button></form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-mist-700 hover:bg-mist-100">Sign in</Link>
              <Link href="/register" className="btn-primary btn-sm">Create account</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
