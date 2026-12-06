"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { notify } from "@/MainApp";
import { saveCart } from "../../../features/cart/cart.actions";
import type { CartDetail } from "../../../features/cart/cart.types";
import type { Product } from "../../../shared/types";

type EcommerceCartContextValue = {
  cart: CartDetail[];
  products: Product[];
  cartCount: number;
  addToCart: (product: Product) => void;
  setQuantity: (product: Product, quantity: number) => void;
  flushCart: () => Promise<void>;
  clearAfterCheckout: () => void;
};

const EcommerceCartContext = createContext<EcommerceCartContextValue | null>(null);

export function EcommerceStateProvider({
  initialCart,
  initialProducts,
  children,
}: {
  initialCart: CartDetail[];
  initialProducts: Product[];
  children: ReactNode;
}) {
  const [cart, setCart] = useState(initialCart);
  const [products, setProducts] = useState(initialProducts);
  const cartRef = useRef(initialCart);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => setProducts(initialProducts), [initialProducts]);

  const persist = useCallback((snapshot: CartDetail[]) => {
    const lines = snapshot.map(line => ({ product_id: line.product.id, quantity: line.quantity }));
    const nextSave = saveQueueRef.current.catch(() => undefined).then(() => saveCart(lines));
    saveQueueRef.current = nextSave;
    return nextSave;
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (dirtyRef.current) {
      void persist(cartRef.current).catch(error => {
        notify.error(error instanceof Error ? error.message : "Your bag could not be saved.");
      });
    }
  }, [persist]);

  const scheduleSave = useCallback((snapshot: CartDetail[]) => {
    dirtyRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void persist(snapshot).then(() => {
        if (cartRef.current === snapshot) dirtyRef.current = false;
      }).catch(error => {
        notify.error(error instanceof Error ? error.message : "Your bag could not be saved. Please try again.");
      });
    }, 450);
  }, [persist]);

  const commit = useCallback((next: CartDetail[]) => {
    cartRef.current = next;
    setCart(next);
    scheduleSave(next);
  }, [scheduleSave]);

  const addToCart = useCallback((product: Product) => {
    if (product.stock < 1) {
      notify.error("This item is out of stock.");
      return;
    }
    const current = cartRef.current;
    const existing = current.find(line => line.product.id === product.id);
    if (existing && existing.quantity >= product.stock) {
      notify.error("You have reached the available stock.");
      return;
    }
    const next = existing
      ? current.map(line => line.product.id === product.id
          ? { ...line, product, quantity: line.quantity + 1 }
          : line)
      : [...current, { product_id: product.id, quantity: 1, product }];
    commit(next);
    notify.success("Added to your bag.");
  }, [commit]);

  const setQuantity = useCallback((product: Product, quantity: number) => {
    const current = cartRef.current;
    if (quantity > product.stock) {
      notify.error("You have reached the available stock.");
      return;
    }
    const alreadyInCart = current.some(line => line.product.id === product.id);
    const next = quantity <= 0
      ? current.filter(line => line.product.id !== product.id)
      : current.some(line => line.product.id === product.id)
        ? current.map(line => line.product.id === product.id ? { ...line, product, quantity } : line)
        : [...current, { product_id: product.id, quantity, product }];
    commit(next);
    if (!alreadyInCart && quantity > 0) notify.success("Added to your bag.");
  }, [commit]);

  const flushCart = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (dirtyRef.current) {
      const snapshot = cartRef.current;
      await persist(snapshot);
      if (cartRef.current === snapshot) dirtyRef.current = false;
    } else {
      await saveQueueRef.current;
    }
  }, [persist]);

  const clearAfterCheckout = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    dirtyRef.current = false;
    cartRef.current = [];
    setCart([]);
  }, []);

  const value = useMemo(() => ({
    cart,
    products,
    cartCount: cart.reduce((total, line) => total + line.quantity, 0),
    addToCart,
    setQuantity,
    flushCart,
    clearAfterCheckout,
  }), [cart, products, addToCart, setQuantity, flushCart, clearAfterCheckout]);

  return <EcommerceCartContext.Provider value={value}>{children}</EcommerceCartContext.Provider>;
}

export function useEcommerceCart() {
  const value = useContext(EcommerceCartContext);
  if (!value) throw new Error("useEcommerceCart must be used inside EcommerceStateProvider.");
  return value;
}
