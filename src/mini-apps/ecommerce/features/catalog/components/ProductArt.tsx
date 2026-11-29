// ============================================================================
// PRODUCT ART
// Reusable product image and fallback artwork used across storefront and admin.
// ============================================================================
import type { Product } from '../../../shared/types';

export function ProductArt({ product, large = false, square = false, imageOverride }: { product?: Product | null; large?: boolean; square?: boolean; imageOverride?: string }) {
  const safeProduct = product && typeof product === 'object' ? product : null;
  const productName = typeof safeProduct?.name === 'string' && safeProduct.name.trim() ? safeProduct.name : 'ShopCraft Product';
  const productCategory = typeof safeProduct?.category === 'string' ? safeProduct.category : '';
  const productImage = imageOverride || (Array.isArray(safeProduct?.images) && safeProduct.images.length ? safeProduct.images[0] : typeof safeProduct?.image === 'string' ? safeProduct.image : '');
  const palettes: Record<string, string> = {
    Footwear: 'from-orange-100 to-amber-200', Bags: 'from-stone-200 to-orange-100',
    Tech: 'from-slate-200 to-blue-100', Accessories: 'from-amber-100 to-yellow-200',
    Clothing: 'from-rose-100 to-orange-100', Home: 'from-emerald-100 to-teal-100',
  };
  const symbols: Record<string, string> = { Footwear: 'SNEAKERS', Bags: 'WEEKENDER', Tech: 'AUDIO', Accessories: 'TIME', Clothing: 'ESSENTIALS', Home: 'LIGHT' };
  return (
    <div className={'relative flex items-center justify-center overflow-hidden bg-gradient-to-br ' + (palettes[productCategory] || 'from-stone-100 to-stone-200') + (large ? ' aspect-[5/4]' : square ? ' aspect-square' : ' aspect-[4/3]')}>
      {productImage ? <img src={productImage} alt={productName} className="h-full w-full object-cover" /> : (
        <div className="text-center text-color_4">
          <div className="mb-2 text-[10px] font-bold tracking-[0.35em] opacity-60">{symbols[productCategory] || 'SHOPCRAFT'}</div>
          <div className="font-serif text-4xl italic sm:text-5xl">{productName.split(' ').slice(0, 2).join(' ')}</div>
          <div className="mt-3 text-[9px] tracking-[0.3em] opacity-60">SHOPCRAFT / OBJECTS FOR EVERY DAY</div>
        </div>
      )}
      {safeProduct?.featured && <span className="absolute left-3 top-3 rounded-full bg-color_2/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-color_4">Featured</span>}
    </div>
  );
}
