// ============================================================================
// E-COMMERCE FORMATTERS
// Small display helpers shared by storefront, customer, and admin screens.
// ============================================================================
import type { Product } from '../data/types';

export const money = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

export function formatReviewDate(value?: string) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  const elapsed = Math.max(0, Date.now() - date.getTime());
  const days = elapsed / 86_400_000;
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

  if (days < 1) {
    const hours = Math.floor(elapsed / 3_600_000);
    if (hours < 1) {
      const minutes = Math.floor(elapsed / 60_000);
      return minutes < 1 ? 'Just now' : relative.format(-minutes, 'minute');
    }
    return relative.format(-hours, 'hour');
  }
  if (days < 7) return relative.format(-Math.floor(days), 'day');
  if (days < 30) return relative.format(-Math.floor(days / 7), 'week');
  if (days < 365) return relative.format(-Math.max(1, Math.floor(days / 30.4375)), 'month');
  if (days < 730) return relative.format(-Math.floor(days / 365.25), 'year');
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(date);
}
export const discountPercent = (product: Product) => Number.isFinite(product.discount_percent) ? Math.min(95, Math.max(0, Number(product.discount_percent))) : product.compare_at_price && product.compare_at_price > product.price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0;
export const salePrice = (product: Product) => product.price;