'use client';

// ============================================================================
// ADMIN PRODUCT MANAGEMENT
// Saves products, creates categories, and validates bulk JSON imports.
// ============================================================================

import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { Product } from '../../data/types';
import { createProduct, updateProduct } from '../../data/actions';
import { notify } from '@/MainApp';
import { createProductCategory as createEcommerceCategory } from '../products/products.actions';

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

type Args = {
  editing: Product | null;
  productForm: ProductForm;
  newCategoryName: string;
  allProductCategories: string[];
  customCategories: string[];
  productJson: string;
  loadData: () => Promise<void>;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setEditing: Dispatch<SetStateAction<Product | null>>;
  setProductForm: Dispatch<SetStateAction<ProductForm>>;
  setCategoryBusy: Dispatch<SetStateAction<boolean>>;
  setCustomCategories: Dispatch<SetStateAction<string[]>>;
  setCategoryFilter: Dispatch<SetStateAction<string>>;
  setNewCategoryName: Dispatch<SetStateAction<string>>;
  setShowCreateCategory: Dispatch<SetStateAction<boolean>>;
  setJsonError: Dispatch<SetStateAction<string>>;
  setProductJson: Dispatch<SetStateAction<string>>;
};

const EMPTY_PRODUCT_FORM: ProductForm = {
  name: '',
  description: '',
  category: 'Footwear',
  price: '1999',
  discount: '0',
  stock: '10',
  image: '',
  images: [''],
};

export function useAdminProductManagement({
  editing,
  productForm,
  newCategoryName,
  allProductCategories,
  customCategories,
  productJson,
  loadData,
  setBusy,
  setEditing,
  setProductForm,
  setCategoryBusy,
  setCustomCategories,
  setCategoryFilter,
  setNewCategoryName,
  setShowCreateCategory,
  setJsonError,
  setProductJson,
}: Args) {
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);

    try {
      const images = productForm.images.map(url => url.trim()).filter(Boolean);
      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        category: productForm.category,
        price: Math.round(Number(productForm.price) * (1 - Number(productForm.discount) / 100)),
        compare_at_price: Number(productForm.discount) > 0 ? Number(productForm.price) : undefined,
        discount_percent: Number(productForm.discount),
        stock: Number(productForm.stock),
        images,
        image: images[0] || productForm.image.trim(),
        active: true,
      };

      if (
        !payload.name ||
        !payload.description ||
        !Number.isFinite(payload.price) ||
        payload.price <= 0 ||
        !Number.isInteger(payload.stock) ||
        payload.stock < 0 ||
        !Number.isInteger(payload.discount_percent) ||
        payload.discount_percent < 0 ||
        payload.discount_percent > 95
      ) {
        throw new Error('Enter valid product details. Discount must be a whole number from 0 to 95.');
      }

      if (editing) await updateProduct(editing.id, payload);
      else await createProduct(payload);

      setEditing(null);
      setProductForm(EMPTY_PRODUCT_FORM);
      await loadData();
      notify.success(editing ? 'Product updated.' : 'Product created.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not save product.');
    } finally {
      setBusy(false);
    }
  }

  async function createProductCategory() {
    const name = newCategoryName.trim().replace(/\s+/g, ' ');
    if (!name) return notify.error('Enter a category name.');
    if (allProductCategories.some(category => category.toLowerCase() === name.toLowerCase())) {
      return notify.error('That category already exists.');
    }

    setCategoryBusy(true);
    try {
      await createEcommerceCategory(name);
      setCustomCategories(current => [...current, name]);
      setProductForm(current => ({ ...current, category: name }));
      setCategoryFilter(name);
      setNewCategoryName('');
      setShowCreateCategory(false);
      notify.success('Category created.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not create category.');
    } finally {
      setCategoryBusy(false);
    }
  }

  async function importProductsFromJson() {
    setJsonError('');
    let parsed: unknown;

    try {
      const cleanedJson = productJson.trim()
        .replace(/^\x60\x60\x60(?:json)?\s*/i, '')
        .replace(/\s*\x60\x60\x60$/, '');
      parsed = JSON.parse(cleanedJson);
    } catch {
      setJsonError('That JSON is not valid. Check commas, quotes, and brackets.');
      return;
    }

    const entries = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { products?: unknown }).products)
        ? (parsed as { products: unknown[] }).products
        : null;

    if (!entries || entries.length === 0) {
      setJsonError('Paste a JSON array of products, or an object with a "products" array.');
      return;
    }

    const allowedCategories = [
      ...new Set(['Footwear', 'Bags', 'Tech', 'Accessories', 'Clothing', 'Home', ...customCategories]),
    ];
    const validated: Array<{
      name: string;
      description: string;
      category: string;
      price: number;
      stock: number;
      image?: string;
      images?: string[];
      discount_percent: number;
      active: boolean;
      featured: boolean;
    }> = [];

    for (let index = 0; index < entries.length; index++) {
      const item = entries[index];
      const label = 'Product ' + (index + 1);

      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        setJsonError(label + ' must be a JSON object.');
        return;
      }

      const row = item as Record<string, unknown>;
      const name = typeof row.name === 'string' ? row.name.trim() : '';
      const description = typeof row.description === 'string' ? row.description.trim() : '';
      const categoryValue = typeof row.category === 'string' ? row.category.trim() : '';
      const price = row.price;
      const stock = row.stock;
      const discount = row.discount_percent === undefined ? 0 : row.discount_percent;
      const image = row.image;
      const images = row.images;

      if (images !== undefined && (!Array.isArray(images) || images.some(value => typeof value !== 'string'))) {
        setJsonError(label + ': "images" must be an array of image URL strings.');
        return;
      }
      if (!name || !description) {
        setJsonError(label + ': "name" and "description" are required text fields.');
        return;
      }
      if (!allowedCategories.includes(categoryValue)) {
        setJsonError(label + ': category must be one of ' + allowedCategories.join(', ') + '.');
        return;
      }
      if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
        setJsonError(label + ': "price" must be a number greater than zero.');
        return;
      }
      if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
        setJsonError(label + ': "stock" must be a whole number (zero or more).');
        return;
      }
      if (typeof discount !== 'number' || !Number.isInteger(discount) || discount < 0 || discount > 95) {
        setJsonError(label + ': "discount_percent" must be a whole number from 0 to 95.');
        return;
      }
      if (image !== undefined && typeof image !== 'string') {
        setJsonError(label + ': "image" must be a URL string or omitted.');
        return;
      }
      if (row.active !== undefined && typeof row.active !== 'boolean') {
        setJsonError(label + ': "active" must be true or false.');
        return;
      }
      if (row.featured !== undefined && typeof row.featured !== 'boolean') {
        setJsonError(label + ': "featured" must be true or false.');
        return;
      }

      validated.push({
        name,
        description,
        category: categoryValue,
        price,
        stock,
        ...(typeof image === 'string' && image.trim() ? { image: image.trim() } : {}),
        ...(Array.isArray(images) && images.length
          ? { images: images.map(value => (value as string).trim()).filter(Boolean) }
          : {}),
        discount_percent: discount,
        active: typeof row.active === 'boolean' ? row.active : true,
        featured: typeof row.featured === 'boolean' ? row.featured : false,
      });
    }

    setBusy(true);
    try {
      for (const product of validated) {
        await createProduct({
          ...product,
          price: Math.round(product.price * (1 - product.discount_percent / 100)),
          compare_at_price: product.discount_percent > 0 ? product.price : undefined,
        });
      }

      setProductJson('');
      await loadData();
      notify.success(validated.length + ' product' + (validated.length === 1 ? '' : 's') + ' imported.');
    } catch (error) {
      notify.error(
        error instanceof Error
          ? error.message
          : 'Product import stopped. Some earlier products may already have been added.',
      );
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  return { saveProduct, createProductCategory, importProductsFromJson };
}
