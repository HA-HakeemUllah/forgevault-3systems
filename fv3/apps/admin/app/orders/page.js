import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Form from '@forgevault/core/ui/Form';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { refundOrderItem } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Orders & refunds' };

export default async function AdminOrders() {
  await requireUser();
  const orders = await db.order.findMany({
    where: { status: 'PAID' },
    orderBy: { paidAt: 'desc' },
    take: 50,
    include: { buyer: { select: { email: true } }, items: { include: { product: { select: { title: true } }, seller: { select: { studioName: true } } } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="h1">Orders & refunds</h1>
      <p className="text-sm text-slate-500">Refunding removes the seller’s share from their ledger and revokes the buyer’s download. Return the buyer’s money from your payment gateway separately.</p>
      {orders.length === 0 && <p className="card text-slate-500">No paid orders yet.</p>}
      {orders.map((o) => (
        <div key={o.id} className="card space-y-2">
          <p className="text-sm"><strong>{o.receiptNo}</strong> · {o.buyer.email} · {dateShort(o.paidAt)} · {fmt(o.totalCents)}</p>
          {o.items.map((it) => (
            <div key={it.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
              <span>{it.product.title} <span className="text-xs text-slate-400">({it.seller.studioName}) · fee {fmt(it.feeCents)} · seller {fmt(it.sellerShareCents)}</span></span>
              {it.status === 'ACTIVE' ? (
                <Form action={refundOrderItem} submitLabel="Refund" submitClass="btn-danger btn-sm" className="flex items-start gap-2">
                  <input type="hidden" name="itemId" value={it.id} />
                </Form>
              ) : <StatusBadge status="REFUNDED" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
