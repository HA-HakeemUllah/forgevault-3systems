import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { ClearCart } from '@/components/CartWidgets';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My downloads' };

export default async function OrdersPage({ searchParams }) {
  const user = await requireUser();
  const orders = await db.order.findMany({
    where: { buyerId: user.id, status: { in: ['PAID', 'PENDING'] } },
    orderBy: { createdAt: 'desc' },
    include: { items: { include: { product: { include: { seller: { select: { studioName: true } } } } } } },
  });

  return (
    <div className="space-y-5">
      {searchParams?.paid && <ClearCart />}
      <h1 className="h1">My downloads</h1>
      {searchParams?.paid && <p className="alert-ok">Payment received — your files are ready below.</p>}
      {orders.length === 0 && <p className="card text-slate-500">No purchases yet. <Link href="/browse" className="font-semibold text-brand-600">Browse assets</Link></p>}

      {orders.map((o) => (
        <div key={o.id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold">Order {o.receiptNo}</p>
              <p className="text-xs text-slate-500">{dateShort(o.createdAt)} · {fmt(o.totalCents)}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={o.status} />
              {o.status === 'PENDING' && <Link href={`/pay/${o.id}`} className="btn-primary btn-sm">Pay now</Link>}
            </div>
          </div>
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {o.items.map((it) => (
              <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <Cover seed={it.product.title} className="h-12 w-20 shrink-0" rounded="rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${it.product.slug}`} className="font-semibold hover:text-brand-600">{it.product.title}</Link>
                  <p className="text-xs text-slate-500">by {it.product.seller.studioName} · Licence <span className="font-mono">{it.licenseKey}</span></p>
                </div>
                {o.status === 'PAID' && (it.status === 'ACTIVE'
                  ? <div className="flex gap-2"><a href={`/api/download/${it.id}`} className="btn-accent btn-sm"><Icon name="download" className="h-4 w-4" /> Download</a><Link href={`/product/${it.product.slug}#reviews`} className="btn-ghost btn-sm">Review</Link></div>
                  : <StatusBadge status="REFUNDED" />)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
