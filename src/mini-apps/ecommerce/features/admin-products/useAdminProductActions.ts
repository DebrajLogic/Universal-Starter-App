// ============================================================================
 // ADMIN PRODUCT ACTIONS
 // Catalog actions shared by the Admin Products screen.
 // ============================================================================
'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { Product } from '../../data/types';
import { updateProduct, deleteProduct as removeProduct } from '../../data/actions';
import { discountPercent } from '../../lib/formatters';
import { notify } from '@/MainApp';

type ProductForm = {
  name: string;
  description: string;
  category: string;
  price: string;
  discount: string;
  stock: string;
  image: string;
  images: string[];
};

export function useAdminProductActions({
  setProducts,
  setEditing,
  setProductView,
  setProductForm,
  setSelectedProductImage,
  loadData,
}: {
  setProducts: Dispatch<SetStateAction<Product[]>>;
  setEditing: Dispatch<SetStateAction<Product | null>>;
  setProductView: Dispatch<SetStateAction<'add' | 'bulk' | 'listed'>>;
  setProductForm: Dispatch<SetStateAction<ProductForm>>;
  setSelectedProductImage: Dispatch<SetStateAction<number>>;
  loadData: () => Promise<void>;
}) {
  async function toggleProduct(product: Product) {
    try {
      await updateProduct(product.id, { active: !product.active });
      await loadData();
      notify.success(product.active ? 'Product hidden from the store.' : 'Product is live in the store.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Update failed.');
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm('Delete “' + product.name + '”? This cannot be undone.')) return;
    try {
      await removeProduct(product.id);
      setEditing(current => current?.id === product.id ? null : current);
      await loadData();
      notify.success('Product deleted.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not delete product.');
    }
  }

  async function changeProductStock(product: Product, amount: number) {
    const nextStock = Math.max(0, product.stock + amount);
    try {
      await updateProduct(product.id, { stock: nextStock });
      setProducts(current => current.map(item => item.id === product.id ? { ...item, stock: nextStock } : item));
      notify.success('Stock updated.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update stock.');
    }
  }

  async function setProductStock(product: Product, value: number) {
    const nextStock = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    try {
      await updateProduct(product.id, { stock: nextStock });
      setProducts(current => current.map(item => item.id === product.id ? { ...item, stock: nextStock } : item));
      notify.success('Stock updated.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update stock.');
    }
  }

  function startEdit(product: Product) {
    setEditing(product);
    setProductView('add');
    const existingImages = Array.isArray(product.images) && product.images.length
      ? product.images
      : product.image ? [product.image] : [''];
    setProductForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(product.compare_at_price || product.price),
      discount: String(discountPercent(product)),
      stock: String(product.stock),
      image: existingImages[0] || '',
      images: existingImages,
    });
    setSelectedProductImage(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return { toggleProduct, deleteProduct, changeProductStock, setProductStock, startEdit };
}
