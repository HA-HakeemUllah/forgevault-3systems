import { notFound } from 'next/navigation';
import { db } from '@forgevault/core/db';
import { dateShort } from '@forgevault/core/format';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { Stars, EmptyState } from '@forgevault/core/ui/kit';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

async function load(key) {
  return db.sellerProfile.findFirst({
    where: { OR: [{ slug: key }, { id: key }], status: 'APPROVED' },
    include: { user: { select: { name: true } } },
  });
}

export async function generateMetadata({ params }) {
  const s = await load(params.key);
  return s ? { title: `${s.studioName} — store`, description: s.tagline || s.specialty } : {};
}

// Public store page of one creator: profile, portfolio and every product that passed review.
export default async function CreatorPage({ params }) {
  const s = await load(params.key);
  if (!s) notFound();

  const products = await db.product.findMany({
    where: { sellerId: s.id, status: 'PUBLISHED', category: { isActive: true } },
    orderBy: { publishedAt: 'desc' },
    include: { category: true, seller: { select: { studioName: true, slug: true } } },
  });
  const sales = products.reduce((a, p) => a + p.salesCount, 0);
  const rated = products.filter((p) => p.ratingCount > 0);
  const avg = rated.length ? rated.reduce((a, p) => a + p.ratingAvg, 0) / rated.length : 0;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-vault border border-mist-200 bg-white shadow-soft">
        <Cover seed={`${s.studioName}-banner`} className="h-40 sm:h-52" rounded="rounded-none" />
        <div className="relative px-6 pb-7 sm:px-10">
          <Cover seed={s.studioName} className="-mt-12 h-24 w-24 border-4 border-white shadow-lift" rounded="rounded-3xl" />
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="h1">{s.studioName}</h1>
              {s.tagline && <p className="mt-1.5 text-lg text-mist-600">{s.tagline}</p>}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-mist-600">
                <span className="flex items-center gap-1.5"><Icon name="tag" className="h-4 w-4 text-brand-600" />{s.specialty}</span>
                <span className="flex items-center gap-1.5"><Icon name="home" className="h-4 w-4 text-brand-600" />{s.country}</span>
                <span className="flex items-center gap-1.5"><Icon name="clock" className="h-4 w-4 text-brand-600" />Creator since {dateShort(s.approvedAt || s.createdAt)}</span>
              </div>
            </div>
            <a href={s.portfolioUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost"><Icon name="external" className="h-4 w-4" /> Portfolio</a>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
            <div className="rounded-2xl bg-mist-100 p-3.5"><p className="font-display text-2xl font-bold text-ink">{products.length}</p><p className="text-xs text-mist-600">products</p></div>
            <div className="rounded-2xl bg-mist-100 p-3.5"><p className="font-display text-2xl font-bold text-ink">{sales}</p><p className="text-xs text-mist-600">sales</p></div>
            <div className="rounded-2xl bg-mist-100 p-3.5"><p className="font-display text-2xl font-bold text-ink">{avg ? avg.toFixed(1) : '—'}</p><div className="text-xs text-mist-600">{avg ? <Stars value={avg} /> : 'no ratings yet'}</div></div>
          </div>

          {s.about && <p className="mt-6 max-w-3xl whitespace-pre-line leading-relaxed text-mist-700">{s.about}</p>}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="h1">Products by {s.studioName}</h2>
        {products.length === 0 ? (
          <EmptyState icon="box" title="No products live yet">This creator is preparing their first launch. Check back soon.</EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </section>
    </div>
  );
}
