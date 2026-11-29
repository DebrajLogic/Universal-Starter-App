'use client';

// ============================================================================
// SHOPPING CART
// Owns cart calculations and stock-aware quantity actions.
// Cart persistence remains in the app controller because it follows auth state.
// ============================================================================

import { useMemo, type Dispatch, type SetStateAction } from 'react';
import type { CartLine, Product } from '../../data/types';
import { salePrice } from '../../lib/formatters';
import { notify } from '@/MainApp';

type CartDetails = CartLine & { product: Product };

type Args = {
  cart: CartLine[];
  products: Product[];
  setCart: Dispatch<SetStateAction<CartLine[]>>;
};

export function useShoppingCart({ cart, products, setCart }: Args) {
  const cartDetails = useMemo(
    () => cart
      .map(line => {
        const product = products.find(item => item.id === line.product_id);
        return product ? { ...line, product } : null;
      })
      .filter(Boolean) as CartDetails[],
    [cart, products],
  );

  const subtotal = cartDetails.reduce(
    (sum, line) => sum + salePrice(line.product) * line.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 3000 ? 0 : 99;
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  function addToCart(product: Product) {
    if (product.stock < 1) return notify.error('This item is out of stock.');

    setCart(current => {
      const found = current.find(line => line.product_id === product.id);
      if (found) {
        return current.map(line =>
          line.product_id === product.id
            ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return [...current, { product_id: product.id, quantity: 1 }];
    });

    notify.success('Added to your bag.');
  }

  function updateQuantity(productId: string, quantity: number) {
    const product = products.find(item => item.id === productId);

    if (quantity <= 0) {
      setCart(current => current.filter(line => line.product_id !== productId));
      return;
    }

    if (product && quantity > product.stock) {
      return notify.error('You have reached the available stock.');
    }

    setCart(current =>
      current.map(line =>
        line.product_id === productId ? { ...line, quantity } : line,
      ),
    );
  }

  return {
    cartDetails,
    subtotal,
    shipping,
    cartCount,
    addToCart,
    updateQuantity,
  };
}
