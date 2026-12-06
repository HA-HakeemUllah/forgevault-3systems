import { notFound, redirect } from 'next/navigation';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { paymentMode } from '@forgevault/core/payments';
import { fmt } from '@forgevault/core/money';
import Form from '@forgevault/core/ui/Form';
import { confirmMockPayment } from '@/app/actions/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Payment' };

// Development-only stand-in for a real payment page.
export default async function PayPage({ params }) {
  const user = await requireUser();
  if (paymentMode() !== 'mock') notFound();

  const order = await db.order.findUnique({ where: { id: params.orderId }, include: { items: { include: { product: true } } } });
  if (!order || order.buyerId !== user.id) notFound();
  if (order.status === 'PAID') redirect('/account/orders');

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <p className="alert-error"><strong>Test mode.</strong> No real money is charged. This page switches off automatically in production.</p>
      <div className="card space-y-4 shadow-lift">
        <h1 className="h1">Order {order.receiptNo}</h1>
        <ul className="divide-y divide-slate-100 text-sm">
          {order.items.map((it) => (
            <li key={it.id} className="flex justify-between py-2"><span>{it.product.title}</span><span>{fmt(it.priceCents)}</span></li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold"><span>Total</span><span>{fmt(order.totalCents)}</span></p>
        <Form action={confirmMockPayment} submitLabel="Simulate successful payment" submitClass="btn-accent w-full">
          <input type="hidden" name="orderId" value={order.id} />
        </Form>
      </div>
    </div>
  );
}
