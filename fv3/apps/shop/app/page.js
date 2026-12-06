import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { CONFIG } from '@forgevault/core/config';
import { fmt } from '@forgevault/core/money';
import { getRules } from '@forgevault/core/settings';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

const LIVE = { status: 'PUBLISHED', seller: { status: 'APPROVED' }, category: { isActive: true } };
const include = { category: true, seller: { select: { studioName: true, slug: true } } };

// Where the three hero cards sit and how they tilt.
const FAN = [
  { cls: 'left-0 top-14 w-52 sm:w-56', r: '-7deg', delay: '.15s' },
  { cls: 'left-1/2 top-0 z-10 w-56 -translate-x-1/2 sm:w-60', r: '2deg', delay: '0s' },
  { cls: 'right-0 top-20 w-48 sm:w-52', r: '8deg', delay: '.3s' },
];
const SAMPLE = [{ title: 'Your theme here' }, { title: 'Next.js Starter Kit' }, { title: 'Dashboard UI Kit' }];

export default async function Home() {
  const [categories, newest, popular, rules] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' }, include: { _count: { select: { products: { where: LIVE } } } } }),
    db.product.findMany({ where: LIVE, orderBy: { publishedAt: 'desc' }, take: 8, include }),
    db.product.findMany({ where: { ...LIVE, salesCount: { gt: 0 } }, orderBy: { salesCount: 'desc' }, take: 4, include }),
    getRules(),
  ]);
  const heroItems = [0, 1, 2].map((i) => newest[i] || SAMPLE[i]);

  return (
    <div className="space-y-16">
      <section className="panel-ink px-6 py-12 sm:px-12 sm:py-16">
        <div className="grid-lines pointer-events-none absolute inset-0" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-xl">
            <h1 className="font-display text-[clamp(2.3rem,5.2vw,4rem)] font-extrabold leading-[1.02] tracking-tight">
              Themes, plugins and UI kits at prices that make sense.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-indigo-200">
              Every product is made by an independent creator and inspected by our team before it appears here.
            </p>
            <form action="/browse" className="relative mt-8 max-w-md">
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-mist-400" />
              <input name="q" placeholder="What are you building?" className="input !rounded-2xl !py-3.5 !pl-12 !pr-28 shadow-deep" aria-label="Search the shop" />
              <button className="btn-accent absolute right-1.5 top-1/2 -translate-y-1/2 !rounded-xl !py-2.5">Search</button>
            </form>
            {categories.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {categories.slice(0, 4).map((c) => (
                  <Link key={c.id} href={`/browse?category=${c.slug}`} className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20">{c.name}</Link>
                ))}
              </div>
            )}
          </div>

          <div className="relative mx-auto h-[23rem] w-full max-w-md" aria-hidden="true">
            {heroItems.map((p, i) => (
              <div key={p.id || p.title} className={`absolute animate-fan-in rounded-[1.25rem] bg-white p-2 shadow-deep ${FAN[i].cls}`} style={{ '--r': FAN[i].r, animationDelay: FAN[i].delay }}>
                <Cover seed={p.title} className="h-32" rounded="rounded-xl" />
                <div className="px-1.5 pb-1 pt-2.5">
                  <p className="truncate font-display text-sm font-semibold text-ink">{p.title}</p>
                  <p className="mt-0.5 text-xs font-bold text-brand-600">{p.priceCents ? fmt(p.priceCents) : 'From $3'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['shield', 'Inspected before listing', 'Our team opens every package. Nothing goes live unchecked.'],
          ['download', 'Instant download', 'Pay once, get your files right away and keep them in your account.'],
          ['refresh', `${rules.holdDays}-day refund window`, 'Something wrong with a product? Ask for a refund within the window.'],
          ['key', 'Clear licensing', 'Every purchase includes a licence key for commercial projects.'],
        ].map(([icon, title, text]) => (
          <div key={title} className="flex gap-3.5 rounded-card border border-mist-200 bg-white/70 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon name={icon} className="h-5 w-5" /></span>
            <div><p className="font-display font-bold text-ink">{title}</p><p className="mt-0.5 text-sm leading-relaxed text-mist-600">{text}</p></div>
          </div>
        ))}
      </section>

      {categories.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between"><h2 className="h1">Shop by category</h2><Link href="/browse" className="text-sm font-bold text-brand-600 hover:text-brand-800">See everything</Link></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link key={c.id} href={`/browse?category=${c.slug}`} className="group">
                <Cover seed={c.name} className="h-28 transition group-hover:brightness-110" rounded="rounded-card">
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-ink">{c._count.products}</span>
                </Cover>
                <p className="mt-2 px-1 font-display font-semibold text-ink group-hover:text-brand-700">{c.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="space-y-5">
          <h2 className="h1">Best sellers</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{popular.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <section className="space-y-5">
        <h2 className="h1">Fresh from our creators</h2>
        {newest.length === 0 ? (
          <div className="card py-12 text-center text-mist-600">New products are on the way. Check back soon.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{newest.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </section>

      <section className="panel-ink flex flex-wrap items-center justify-between gap-6 px-8 py-10">
        <div className="relative max-w-xl">
          <h2 className="font-display text-3xl font-bold tracking-tight">Make something people want to buy?</h2>
          <p className="mt-2 text-indigo-200">Open your own store on {CONFIG.appName}, launch products after a quick review, and withdraw your earnings whenever you need them.</p>
        </div>
        <a href={`${CONFIG.sellerUrl}/register`} className="btn-accent btn-lg relative">Open your store</a>
      </section>
    </div>
  );
}
