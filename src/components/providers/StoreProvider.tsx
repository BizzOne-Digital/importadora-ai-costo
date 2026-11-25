"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * Cart + wishlist state.
 * Guests: persisted in localStorage. Signed-in users: merged and synced to /api/cart and /api/wishlist.
 * The cart only stores product ids/variant/qty; prices are always recomputed by the server.
 */
export type CartLine = { productId: string; variantSku: string; qty: number; savedForLater?: boolean };

type StoreCtx = {
  cart: CartLine[];
  wishlist: string[];
  cartCount: number;
  ready: boolean;
  addToCart: (l: Omit<CartLine, "qty"> & { qty?: number }) => void;
  setQty: (productId: string, variantSku: string, qty: number) => void;
  removeLine: (productId: string, variantSku: string) => void;
  toggleSaved: (productId: string, variantSku: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
};

const Ctx = createContext<StoreCtx | null>(null);
const CART_KEY = "iac_cart_v1";
const WISH_KEY = "iac_wish_v1";

function read<T>(k: string, fb: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export function StoreProvider({ signedIn, children }: { signedIn: boolean; children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial load (+ merge with account on sign-in)
  useEffect(() => {
    const localCart = read<CartLine[]>(CART_KEY, []);
    const localWish = read<string[]>(WISH_KEY, []);
    let cancelled = false;
    async function loadGuest() {
      await Promise.resolve(); // hydrate from storage after the first paint (server renders an empty cart)
      if (cancelled) return;
      setCart(localCart);
      setWishlist(localWish);
      setReady(true);
    }
    if (!signedIn) {
      void loadGuest();
      return () => { cancelled = true; };
    }
    Promise.all([
      fetch("/api/cart", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: localCart, merge: true }) }).then((r) => r.json()),
      fetch("/api/wishlist", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ products: localWish, merge: true }) }).then((r) => r.json()),
    ])
      .then(([c, w]) => {
        if (c.success) setCart(c.items);
        if (w.success) setWishlist(w.products);
      })
      .catch(() => {
        setCart(localCart);
        setWishlist(localWish);
      })
      .finally(() => !cancelled && setReady(true));
    return () => { cancelled = true; };
  }, [signedIn]);

  // Persist locally + debounce server sync
  useEffect(() => {
    if (!ready) return;
    write(CART_KEY, cart);
    if (!signedIn) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      fetch("/api/cart", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: cart }) }).catch(() => {});
    }, 600);
  }, [cart, ready, signedIn]);

  useEffect(() => {
    if (!ready) return;
    write(WISH_KEY, wishlist);
    if (signedIn) fetch("/api/wishlist", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ products: wishlist }) }).catch(() => {});
  }, [wishlist, ready, signedIn]);

  const same = (l: CartLine, p: string, v: string) => l.productId === p && l.variantSku === v;

  const addToCart = useCallback<StoreCtx["addToCart"]>(({ productId, variantSku, qty = 1 }) => {
    setCart((c) => {
      const i = c.findIndex((l) => same(l, productId, variantSku));
      if (i === -1) return [...c, { productId, variantSku, qty: Math.min(999, qty) }];
      const next = [...c];
      next[i] = { ...next[i], qty: Math.min(999, next[i].qty + qty), savedForLater: false };
      return next;
    });
  }, []);
  const setQty = useCallback((p: string, v: string, qty: number) => setCart((c) => c.map((l) => (same(l, p, v) ? { ...l, qty: Math.max(1, Math.min(999, qty)) } : l))), []);
  const removeLine = useCallback((p: string, v: string) => setCart((c) => c.filter((l) => !same(l, p, v))), []);
  const toggleSaved = useCallback((p: string, v: string) => setCart((c) => c.map((l) => (same(l, p, v) ? { ...l, savedForLater: !l.savedForLater } : l))), []);
  const clearCart = useCallback(() => setCart((c) => c.filter((l) => l.savedForLater)), []);
  const toggleWishlist = useCallback((id: string) => setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id].slice(-200))), []);

  const value = useMemo<StoreCtx>(
    () => ({
      cart, wishlist, ready,
      cartCount: cart.filter((l) => !l.savedForLater).reduce((a, l) => a + l.qty, 0),
      addToCart, setQty, removeLine, toggleSaved, clearCart, toggleWishlist,
    }),
    [cart, wishlist, ready, addToCart, setQty, removeLine, toggleSaved, clearCart, toggleWishlist],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}
