import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { CONFIG } from '@forgevault/core/config';
import { Pager, EmptyState } from '@forgevault/core/ui/kit';
import Icon from '@forgevault/core/ui/Icon';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Browse' };

const SORTS = {
  new: { publishedAt: 'desc' },
  popular: { salesCount: 'desc' },
  rating: { ratingAvg: 'desc' },
  'price-asc': { priceCents: 'asc' },
  'price-desc': { priceCents: 'desc' },
};

export default async function Browse({ searchParams }) {
  const q = String(searchParams?.q || '').trim().slice(0, 80);
  const categorySlug = String(searchParams?.category || '');
  const sort = SORTS[searchParams?.sort] ? searchParams.sort : 'new';
  const page = Math.max(1, parseInt(searchParams?.page || '1', 10) || 1);

  const where = { status: 'PUBLISHED', seller: { status: 'APPROVED' }, category: { isActive: true } };
  if (categorySlug) where.category = { slug: categorySlug, isActive: true };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { summary: { contains: q, mode: 'insensitive' } },
      { techSpecs: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [categories, total, products] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    db.product.count({ where }),
    db.product.findMany({
      where, orderBy: SORTS[sort], skip: (page - 1) * CONFIG.pageSize, take: CONFIG.pageSize,
      include: { category: true, seller: { select: { studioName: true, slug: true } } },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / CONFIG.pageSize));
  const params = { ...(q && { q }), ...(categorySlug && { category: categorySlug }), sort };
  const chip = (slug) => `/browse?${new URLSearchParams({ ...(q && { q }), ...(slug && { category: slug }), sort }).toString()}`;
  const current = categories.find((c) => c.slug === categorySlug);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">{current ? current.name : q ? `Results for “${q}”` : 'Everything in the shop'}</h1>
          <p className="mt-1.5 text-sm text-mist-600">{total} product{total === 1 ? '' : 's'} found</p>
        </div>
        <form className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-400" />
            <input name="q" defaultValue={q} placeholder="Search…" className="input !w-52 !py-2 !pl-9" aria-label="Search" />
          </div>
          {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          <select name="sort" defaultValue={sort} className="input !w-auto !py-2" aria-label="Sort by">
            <option value="new">Newest</option>
            <option value="popular">Best selling</option>
            <option value="rating">Top rated</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
          <button className="btn-primary btn-sm !py-2.5">Apply</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={chip('')} className={`chip ${!categorySlug ? 'chip-active' : ''}`}>All</Link>
        {categories.map((c) => <Link key={c.id} href={chip(c.slug)} className={`chip ${categorySlug === c.slug ? 'chip-active' : ''}`}>{c.name}</Link>)}
      </div>

      {products.length === 0 ? (
        <EmptyState icon="search" title="Nothing matches yet">Try a different word, or clear the category filter.</EmptyState>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
      <Pager page={page} pages={pages} basePath="/browse" params={params} />
    </div>
  );
}
