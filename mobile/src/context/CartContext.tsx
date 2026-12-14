import React, { createContext, useContext, useMemo, useState } from 'react';
import { Kitchen, MenuItem } from '../lib/types';

type Line = { item: MenuItem; qty: number };
type Ctx = {
  kitchen: Kitchen | null; lines: Line[]; count: number; subtotal: number;
  add: (k: Kitchen, i: MenuItem) => void; remove: (i: MenuItem) => void; qtyOf: (id: string) => number; clear: () => void;
};
const CartCtx = createContext<Ctx>(null as any);

// Mirrors server rules for display only. The server recalculates everything on checkout.
export const DELIVERY_FEE = 25, FREE_ABOVE = 299, TAX = 0.05;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const value = useMemo<Ctx>(() => ({
    kitchen, lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.qty * l.item.price, 0),
    qtyOf: (id) => lines.find((l) => l.item._id === id)?.qty || 0,
    add: (k, item) => {
      // One kitchen per cart, like most delivery apps.
      if (kitchen && kitchen._id !== k._id) { setKitchen(k); setLines([{ item, qty: 1 }]); return; }
      setKitchen(k);
      setLines((ls) => ls.some((l) => l.item._id === item._id) ? ls.map((l) => l.item._id === item._id ? { ...l, qty: Math.min(20, l.qty + 1) } : l) : [...ls, { item, qty: 1 }]);
    },
    remove: (item) => setLines((ls) => {
      const next = ls.map((l) => l.item._id === item._id ? { ...l, qty: l.qty - 1 } : l).filter((l) => l.qty > 0);
      if (!next.length) setKitchen(null);
      return next;
    }),
    clear: () => { setLines([]); setKitchen(null); },
  }), [kitchen, lines]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
export const useCart = () => useContext(CartCtx);
