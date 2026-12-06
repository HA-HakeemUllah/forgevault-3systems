'use client';

import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import Form from '@forgevault/core/ui/Form';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { startCheckout } from '@/app/actions/shop';

export default function CartPage() {
  const { items, remove } = useCart();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="h1">Your cart</h1>
      {items.length === 0 ? (
        <div className="card grid place-items-center gap-3 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon name="cart" className="h-7 w-7" /></span>
          <p className="font-display text-lg font-bold">Your cart is empty</p>
          <Link href="/browse" className="btn-primary">Browse the shop</Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-[1fr_280px]">
          <div className="space-y-3">
            {items.map((i) => (
              <div key={i.id} className="card flex items-center gap-4 !p-3">
                <Cover seed={i.title} className="h-16 w-24 shrink-0" rounded="rounded-xl" />
                <Link href={`/product/${i.slug}`} className="min-w-0 flex-1 truncate font-display font-semibold hover:text-brand-700">{i.title}</Link>
                <button type="button" onClick={() => remove(i.id)} className="btn-danger btn-sm">Remove</button>
              </div>
            ))}
          </div>
          <div className="card h-fit space-y-4 shadow-lift">
            <p className="font-display text-lg font-bold">{items.length} item{items.length > 1 ? 's' : ''}</p>
            <p className="text-sm text-mist-600">Final prices are confirmed securely at checkout, straight from the shop catalogue.</p>
            <Form action={startCheckout} submitLabel="Continue to payment" submitClass="btn-accent btn-lg w-full">
              <input type="hidden" name="ids" value={JSON.stringify(items.map((i) => i.id))} />
            </Form>
          </div>
        </div>
      )}
    </div>
  );
}
