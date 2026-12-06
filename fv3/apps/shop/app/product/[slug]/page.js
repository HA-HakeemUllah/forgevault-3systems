import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@forgevault/core/db';
import { getCurrentUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { bytes, dateShort } from '@forgevault/core/format';
import { getRules } from '@forgevault/core/settings';
import { AddToCart } from '@/components/CartWidgets';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { Stars } from '@forgevault/core/ui/kit';
import Form from '@forgevault/core/ui/Form';
import { submitReview } from '@/app/actions/shop';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const p = await db.product.findUnique({ where: { slug: params.slug }, select: { title: true, summary: true } });
  return p ? { title: p.title, description: p.summary } : {};
}

export default async function ProductPage({ params }) {
  const user = await getCurrentUser();
  const product = await db.product.findUnique({
    where: { slug: params.slug },
    include: {
      category: true,
      seller: { select: { id: true, studioName: true, status: true, country: true, slug: true, tagline: true } },
      reviews: { orderBy: { createdAt: 'desc' }, take: 20, include: { user: { select: { name: true } } } },
    },
  });
  if (!product) notFound();

  // Only products approved by the admin (from an approved seller, in an active category) are visible here.
  const live = product.status === 'PUBLISHED' && product.seller.status === 'APPROVED' && product.category.isActive;
  if (!live) notFound();

  const [rules, owned] = await Promise.all([
    getRules(),
    user ? db.orderItem.findFirst({ where: { productId: product.id, status: 'ACTIVE', order: { buyerId: user.id, status: 'PAID' } } }) : null,
  ]);
  const myReview = user ? product.reviews.find((r) => r.userId === user.id) : null;
  const storeHref = `/creator/${product.seller.slug || product.seller.id}`;

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-sm text-mist-500" aria-label="Breadcrumb">
        <Link href="/browse" className="hover:text-brand-700">Shop</Link><span>/</span>
        <Link href={`/browse?category=${product.category.slug}`} className="hover:text-brand-700">{product.category.name}</Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-7">
          <Cover seed={product.title} className="h-64 sm:h-80" rounded="rounded-vault" />

          <div className="space-y-3">
            <h1 className="h1 !text-[clamp(1.8rem,3.6vw,2.6rem)]">{product.title}</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-mist-600">{product.summary}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-mist-600">
              <Stars value={product.ratingAvg} count={product.ratingCount} />
              <span>{product.salesCount} sale{product.salesCount === 1 ? '' : 's'}</span>
              <Link href={storeHref} className="font-bold text-brand-700 hover:underline">by {product.seller.studioName}</Link>
            </div>
          </div>

          <section className="card space-y-3">
            <h2 className="h2">About this product</h2>
            <div className="whitespace-pre-line leading-relaxed text-mist-700">{product.description}</div>
          </section>

          <section id="reviews" className="space-y-3">
            <h2 className="h2">Reviews</h2>
            {product.reviews.length === 0 && <p className="card text-sm text-mist-600">No reviews yet. Buyers can leave one after downloading.</p>}
            {product.reviews.map((r) => (
              <div key={r.id} className="card">
                <div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-xs text-mist-500">{dateShort(r.createdAt)}</span></div>
                <p className="mt-2 text-sm leading-relaxed text-mist-700">{r.comment}</p>
                <p className="mt-1.5 text-xs font-semibold text-mist-500">{r.user.name.split(' ')[0]}</p>
              </div>
            ))}
            {owned && (
              <div className="card">
                <h3 className="mb-3 font-display font-bold">{myReview ? 'Update your review' : 'Leave a review'}</h3>
                <Form action={submitReview.bind(null, product.id)} submitLabel="Post review">
                  <div>
                    <label className="label">Rating</label>
                    <select name="rating" defaultValue={myReview?.rating || 5} className="input">
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 && 's'}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Comment</label><textarea name="comment" defaultValue={myReview?.comment} required rows={3} className="input" /></div>
                </Form>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-4 shadow-lift">
            <p className="font-display text-4xl font-extrabold tracking-tight text-ink">{fmt(product.priceCents)}</p>
            {owned ? (
              <a href={`/api/download/${owned.id}`} className="btn-accent btn-lg w-full"><Icon name="download" className="h-5 w-5" /> Download your files</a>
            ) : (
              <AddToCart product={{ id: product.id, title: product.title, slug: product.slug }} />
            )}
            {product.demoUrl && <a href={product.demoUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost w-full"><Icon name="eye" className="h-4 w-4" /> Live preview</a>}
            <ul className="space-y-2.5 border-t border-mist-200 pt-4 text-sm text-mist-700">
              <li className="flex gap-2.5"><Icon name="bolt" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />Instant download after payment</li>
              <li className="flex gap-2.5"><Icon name="key" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />Licence key for commercial projects</li>
              <li className="flex gap-2.5"><Icon name="refresh" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{rules.holdDays}-day refund window — <Link href="/legal/refunds" className="font-semibold text-brand-700">policy</Link></li>
              <li className="flex gap-2.5"><Icon name="box" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />Package size {bytes(product.fileSize)} · listed {dateShort(product.publishedAt)}</li>
            </ul>
          </div>

          <Link href={storeHref} className="card card-lift flex items-center gap-3.5 !p-3.5">
            <Cover seed={product.seller.studioName} className="h-14 w-14 shrink-0" rounded="rounded-xl" />
            <div className="min-w-0">
              <p className="truncate font-display font-bold text-ink">{product.seller.studioName}</p>
              <p className="truncate text-xs text-mist-600">{product.seller.tagline || product.seller.country}</p>
              <p className="mt-0.5 text-xs font-bold text-brand-700">Visit store</p>
            </div>
          </Link>

          <div className="card text-sm">
            <p className="label">Requirements</p>
            <p className="leading-relaxed text-mist-700">{product.techSpecs}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
