import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireApprovedSeller } from '@/lib/auth';
import { getBalances } from '@forgevault/core/ledger';
import { commissionForSeller } from '@forgevault/core/settings';
import { uniqueSellerSlug } from '@forgevault/core/account';
import { CONFIG } from '@forgevault/core/config';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { Stat, StatusBadge } from '@forgevault/core/ui/kit';
import ProductForm from '@/components/ProductForm';
import { saveProduct } from '@/app/actions/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My store' };

export default async function MyStore() {
  const user = await requireApprovedSeller();
  let seller = user.seller;
  if (!seller.slug) seller = await db.sellerProfile.update({ where: { id: seller.id }, data: { slug: await uniqueSellerSlug(seller.studioName) } });

  const [bal, rate, categories, products, sales] = await Promise.all([
    getBalances(db, seller.id),
    commissionForSeller(seller),
    db.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    db.product.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: 'desc' }, include: { category: true } }),
    db.orderItem.findMany({
      where: { sellerId: seller.id, order: { status: 'PAID' } }, orderBy: { createdAt: 'desc' }, take: 8,
      include: { product: { select: { title: true } } },
    }),
  ]);
  const live = products.filter((p) => p.status === 'PUBLISHED').length;
  const storeUrl = `${CONFIG.shopUrl}/creator/${seller.slug}`;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-vault border border-mist-200 bg-white shadow-soft">
        <Cover seed={`${seller.studioName}-banner`} className="h-28 sm:h-36" rounded="rounded-none" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6 sm:px-8">
          <div className="flex items-end gap-4">
            <Cover seed={seller.studioName} className="-mt-10 h-20 w-20 shrink-0 border-4 border-white shadow-lift" rounded="rounded-3xl" />
            <div className="pb-1">
              <h1 className="h1">{seller.studioName}</h1>
              <p className="mt-1 text-sm text-mist-600">{seller.tagline || 'Add a tagline in your store profile'}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Icon name="eye" className="h-4 w-4" /> View public store</a>
            <Link href="/store" className="btn-ghost"><Icon name="sliders" className="h-4 w-4" /> Edit profile</Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Available to withdraw" value={fmt(bal.availableCents)} tone="brand" icon="wallet" hint={<Link href="/wallet" className="font-bold text-brand-700">Withdraw</Link>} />
        <Stat label="On hold (refund window)" value={fmt(bal.pendingCents)} tone="accent" icon="clock" />
        <Stat label="Paid out so far" value={fmt(bal.paidOutCents)} tone="green" icon="coins" />
        <Stat label="Products live" value={`${live} of ${products.length}`} icon="box" hint={`You keep ${Math.round((1 - rate) * 1000) / 10}% of each sale`} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="card space-y-5">
          <div>
            <h2 className="h2">Launch a new product</h2>
            <p className="mt-1 text-sm text-mist-600">Fill in the details here. You will upload the ZIP file on the next screen.</p>
          </div>
          <ProductForm categories={categories} rate={rate} action={saveProduct.bind(null, 'new')} />
        </div>

        <aside className="space-y-4">
          <div className="card space-y-4">
            <h2 className="h2">How a launch works</h2>
            <ol className="space-y-4 text-sm text-mist-700">
              <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">1</span><span><strong className="text-ink">Describe it.</strong> Title, price, category and a clear description.</span></li>
              <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">2</span><span><strong className="text-ink">Upload the ZIP.</strong> Your package, up to {Math.round(CONFIG.maxUploadBytes / 1048576)} MB.</span></li>
              <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">3</span><span><strong className="text-ink">Submit for review.</strong> Our team inspects it, then it goes live in the shop.</span></li>
            </ol>
          </div>
        </aside>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="h2">Your products</h2><Link href="/products" className="text-sm font-bold text-brand-700">Manage all</Link></div>
        {products.length === 0 ? (
          <div className="card border-dashed py-10 text-center text-sm text-mist-600">Nothing launched yet. Use the form above to create your first product.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.slice(0, 6).map((p) => (
              <Link key={p.id} href={`/products/${p.id}`} className="card card-lift flex gap-3.5 !p-3">
                <Cover seed={p.title} className="h-20 w-28 shrink-0" rounded="rounded-xl" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="truncate font-display font-semibold text-ink">{p.title}</p>
                  <StatusBadge status={p.status} />
                  <p className="text-xs text-mist-600">{fmt(p.priceCents)} · {p.salesCount} sale{p.salesCount === 1 ? '' : 's'}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card overflow-x-auto !p-0">
        <h2 className="h2 p-5 pb-3">Recent sales</h2>
        <table className="w-full">
          <thead><tr><th className="th">Date</th><th className="th">Product</th><th className="th">Price</th><th className="th">Your share</th><th className="th">Status</th></tr></thead>
          <tbody className="divide-y divide-mist-100">
            {sales.length === 0 && <tr><td className="td text-mist-500" colSpan={5}>No sales yet. Your first one will show up here.</td></tr>}
            {sales.map((s) => (
              <tr key={s.id}><td className="td">{dateShort(s.createdAt)}</td><td className="td font-semibold">{s.product.title}</td><td className="td">{fmt(s.priceCents)}</td><td className="td font-bold text-emerald-700">{fmt(s.sellerShareCents)}</td><td className="td"><StatusBadge status={s.status} /></td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
