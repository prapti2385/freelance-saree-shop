import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { getPublicProduct, getPublicProducts, getShopInfo } from '@/lib/seo';
import { EmptyState } from '@/components/ui';
import { ProductDetailView } from './product-view';

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const [product, shop] = await Promise.all([getPublicProduct(params.id), getShopInfo()]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          titleTag="h1"
          title="This saree is not in the catalogue right now"
          description="It may be sold out or unpublished. Please browse the collection for similar sarees."
          action={
            <Link href="/catalogue" className="btn-primary">
              Back to collection
            </Link>
          }
        />
      </div>
    );
  }

  const relatedList = product.category
    ? await getPublicProducts(`?category=${encodeURIComponent(product.category)}&limit=5&sort=newest`)
    : null;
  const related = relatedList?.items.filter((p) => p.id !== product.id).slice(0, 4) ?? [];

  return <ProductDetailView product={product} shop={shop} related={related} />;
}
