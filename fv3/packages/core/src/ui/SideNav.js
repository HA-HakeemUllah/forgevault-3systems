'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

// items: [{ href, label, icon }]   variant: 'dark' (admin) | 'light' (seller)
export default function SideNav({ items, variant = 'dark' }) {
  const path = usePathname();
  const active = (href) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
  return (
    <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Sections">
      {items.map((it) => {
        const on = active(it.href);
        const cls = variant === 'dark'
          ? `side-link ${on ? 'side-link-active' : ''}`
          : `side-link side-link-light ${on ? 'side-link-light-active' : ''}`;
        return (
          <Link key={it.href} href={it.href} className={cls} aria-current={on ? 'page' : undefined}>
            <Icon name={it.icon} className="h-[18px] w-[18px] shrink-0" />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
