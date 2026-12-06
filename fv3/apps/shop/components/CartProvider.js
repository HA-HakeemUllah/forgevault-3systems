'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const CartContext = createContext(null);
const KEY = 'fv_cart_v2';

// The cart only remembers WHICH products were chosen. Prices are re-read from the database at checkout.
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(saved)) setItems(saved);
    } catch {
      /* ignore corrupted storage */
    }
  }, []);

  const persist = (next) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const add = useCallback((item) => setItems((cur) => {
    if (cur.some((i) => i.id === item.id)) return cur;
    const next = [...cur, item];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    return next;
  }), []);
  const remove = (id) => persist(items.filter((i) => i.id !== id));
  const clear = useCallback(() => {
    setItems([]);
    try { localStorage.removeItem(KEY); } catch {}
  }, []);

  return <CartContext.Provider value={{ items, add, remove, clear }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
