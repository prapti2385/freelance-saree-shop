import Link from 'next/link';
import type { PublicProduct } from '@/lib/types';
import { formatINR } from '@/lib/format';
import { ProductImage } from '@/components/ui';

export function priceRange(product: Pick<PublicProduct, 'minPrice' | 'maxPrice'>): string {
  if (product.maxPrice > product.minPrice) {
    return `${formatINR(product.minPrice)} – ${formatINR(product.maxPrice)}`;
  }
  return formatINR(product.minPrice);
}

export function ShopProductCard({ product }: { product: PublicProduct }) {
  const cover = product.images[0]?.url ?? null;
  const colours = product.variants.map((v) => v.colour);
  const inStockCount = product.variants.filter((v) => v.inStock).length;

  return (
    <Link href={`/catalogue/${product.id}`} className="group block">
      <div className="relative overflow-hidden border border-brand-200/80 bg-brand-50">
        <ProductImage
          src={cover}
          alt={product.name}
          className="aspect-[3/4] w-full"
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
        {product.featured && (
          <span className="absolute left-0 top-3 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-800 shadow-sm">
            Featured
          </span>
        )}
        {inStockCount === 0 ? (
          <span className="absolute right-3 top-3 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-rose-700 shadow-sm">
            Sold out
          </span>
        ) : product.variants.length > 1 && inStockCount === 1 ? (
          <span className="absolute right-3 top-3 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-800 shadow-sm">
            Only 1 colour left
          </span>
        ) : null}
      </div>
      <div className="mt-3.5">
        {product.fabric && (
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-500">{product.fabric}</p>
        )}
        <h3 className="mt-1 line-clamp-1 font-display text-[19px] font-normal leading-snug text-ink group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">
          {product.name}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[12.5px] text-slate-500">
          {[product.design, ...(colours.length > 0 ? [colours.slice(0, 3).join(', ')] : [])].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1.5 text-[15px] font-semibold text-ink">{priceRange(product)}</p>
      </div>
    </Link>
  );
}
