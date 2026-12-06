import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireApprovedSeller } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { PageHeader, StatusBadge, EmptyState } from '@forgevault/core/ui/kit';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Products' };

export default async function SellerProducts() {
  const { seller } = await requireApprovedSeller();
  const products = await db.product.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: 'desc' }, include: { category: true } });

  return (
    <div>
      <PageHeader title="Products" subtitle="Everything you have launched, and where each product is in review." actions={<Link href="/products/new" className="btn-primary"><Icon name="plus" className="h-4 w-4" /> Launch a product</Link>} />
      {products.length === 0 ? (
        <EmptyState icon="upload" title="Launch your first product">Describe it, upload the ZIP and submit it for review.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <Link key={p.id} href={`/products/${p.id}`} className="card card-lift space-y-3 !p-2.5">
              <Cover seed={p.title} className="h-32" rounded="rounded-[0.95rem]" />
              <div className="space-y-2 px-1.5 pb-1.5">
                <p className="line-clamp-1 font-display font-semibold text-ink">{p.title}</p>
                <div className="flex items-center justify-between"><StatusBadge status={p.status} /><span className="text-sm font-bold text-ink">{fmt(p.priceCents)}</span></div>
                <p className="text-xs text-mist-600">{p.category.name} · {p.salesCount} sale{p.salesCount === 1 ? '' : 's'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
