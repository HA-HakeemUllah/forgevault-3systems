'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import Icon from '@forgevault/core/ui/Icon';
import { useCart } from './CartProvider';

export function CartLink() {
  const { items } = useCart();
  return (
    <Link href="/cart" className="btn-ghost btn-sm relative" aria-label={`Cart, ${items.length} items`}>
      <Icon name="cart" className="h-[18px] w-[18px]" />
      <span className="hidden sm:inline">Cart</span>
      {items.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ember-400 px-1 text-[11px] font-extrabold text-ink">{items.length}</span>}
    </Link>
  );
}

export function AddToCart({ product, className = 'btn-primary btn-lg w-full' }) {
  const { items, add } = useCart();
  const inCart = items.some((i) => i.id === product.id);
  return inCart ? (
    <Link href="/cart" className="btn-ghost btn-lg w-full"><Icon name="check" className="h-4 w-4" /> In your cart — view cart</Link>
  ) : (
    <button type="button" className={className} onClick={() => add(product)}>
      <Icon name="cart" className="h-[18px] w-[18px]" /> Add to cart
    </button>
  );
}

export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => { clear(); }, [clear]);
  return null;
}
