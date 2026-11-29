'use client';

// ============================================================================
// CHECKOUT FEATURE
// Owns delivery form state and the order placement workflow.
// Shared cart/account data is passed in by the E-Commerce controller.
// ============================================================================

import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { getProducts } from '../../data/queries';
import { createOrder } from '../../data/actions';
import { reduceEcommerceProductStock } from '../../data/server-actions';
import type { CartLine, OrderItem, Product } from '../../data/types';
import { salePrice } from '../../lib/formatters';
import { notifications, notify, type AuthUser } from '@/MainApp';

type CartDetail = CartLine & { product: Product };

type UseCheckoutOptions = {
  user: AuthUser | null;
  cartDetails: CartDetail[];
  subtotal: number;
  shipping: number;
  loadData: () => Promise<void>;
  setCart: Dispatch<SetStateAction<CartLine[]>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
};

export function useCheckout({
  user,
  cartDetails,
  subtotal,
  shipping,
  loadData,
  setCart,
  setBusy,
}: UseCheckoutOptions) {
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutCity, setCheckoutCity] = useState('');
  const [checkoutPostal, setCheckoutPostal] = useState('');
  const [formError, setFormError] = useState('');

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!checkoutName.trim() || !checkoutPhone.trim() || !checkoutAddress.trim() || !checkoutCity.trim() || !checkoutPostal.trim()) {
      setFormError('Complete every delivery field before placing your order.'); return;
    }
    if (cartDetails.length === 0) { setFormError('Your bag is empty.'); return; }
    setBusy(true);
    try {
      const freshProducts = await getProducts();
      const orderItems: OrderItem[] = [];
      for (const line of cartDetails) {
        const latest = freshProducts.find(p => p.id === line.product.id);
        if (!latest || !latest.active || latest.stock < line.quantity) throw new Error(latest ? latest.name + ' does not have enough stock.' : 'A product in your bag is no longer available.');
        orderItems.push({ product_id: latest.id, name: latest.name, price: salePrice(latest), quantity: line.quantity, image: latest.images?.[0] || latest.image, category: latest.category });
      }
      for (const item of orderItems) {
        const latest = freshProducts.find(p => p.id === item.product_id)!;
        await reduceEcommerceProductStock(latest.id, item.quantity);
      }
      const order = await createOrder({
        user_id: user!.id, customer_name: checkoutName.trim(), customer_email: user!.email,
        items: orderItems, subtotal, shipping, total: subtotal + shipping,
        status: 'placed', address: [checkoutAddress, checkoutCity, checkoutPostal].join(', '),
      });
      setCart([]);
      await notifications.create({ user_id: user!.id, title: 'Order placed', product_name: orderItems[0]?.name, product_image: orderItems[0]?.image, order_id: order.id, message: orderItems.length > 1 ? `${orderItems[0].name} and ${orderItems.length - 1} more item(s) are in your order.` : `${orderItems[0]?.name || 'Your item'} is in your order.`, href: '/ecommerce/orders' }).catch(() => undefined);
      await loadData();
      window.location.href = '/ecommerce/thank-you/' + order.id;
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'We could not place your order. Please try again.');
      await loadData();
    } finally { setBusy(false); }
  }
  return {
    checkoutAddress,
    setCheckoutAddress,
    checkoutName,
    setCheckoutName,
    checkoutPhone,
    setCheckoutPhone,
    checkoutCity,
    setCheckoutCity,
    checkoutPostal,
    setCheckoutPostal,
    formError,
    placeOrder,
  };
}
