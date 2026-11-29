// ============================================================================
// E-COMMERCE SEED PRODUCTS
// First-run demo catalog. Real products are stored through MainApp DB.
// ============================================================================
import type { Product } from './types';

export const PRODUCTS: Array<Omit<Product, 'id' | 'created_at'>> = [
  { name: 'Everyday Runner', description: 'A light, cushioned shoe built for daily miles and long walks.', category: 'Footwear', price: 3499, compare_at_price: 4299, stock: 18, featured: true, active: true },
  { name: 'Canvas Weekender', description: 'A roomy carry-all for quick trips, gym days, and busy weekends.', category: 'Bags', price: 2199, compare_at_price: 2799, stock: 12, featured: true, active: true },
  { name: 'Studio Headphones', description: 'Clear sound, soft ear cups, and a battery that keeps up.', category: 'Tech', price: 4999, compare_at_price: 5999, stock: 9, featured: true, active: true },
  { name: 'Field Watch', description: 'A clean everyday watch with a durable stainless-steel case.', category: 'Accessories', price: 2899, stock: 15, active: true },
  { name: 'Classic Hoodie', description: 'A soft cotton-blend layer for cool mornings and late nights.', category: 'Clothing', price: 1799, compare_at_price: 2199, stock: 24, active: true },
  { name: 'Minimal Desk Lamp', description: 'Warm, focused light for your desk, bedside, or reading corner.', category: 'Home', price: 1599, stock: 7, active: true },
];
