import { getPublicProducts, getShopInfo, shopDisplayName } from '@/lib/seo';
import { CatalogueInner } from './catalogue-view';

// The first page of sarees is built on the server, so search engines and
// customers see the collection at once. The page refreshes every 60 seconds.
export const revalidate = 60;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const category = firstValue(searchParams.category);
  const search = firstValue(searchParams.search);

  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  params.set('sort', 'newest');
  params.set('limit', '12');
  params.set('page', '1');

  const [shop, initialData] = await Promise.all([
    getShopInfo(),
    getPublicProducts(`?${params.toString()}`),
  ]);

  return (
    <CatalogueInner
      initialData={initialData}
      initialCategory={category}
      initialSearch={search}
      shopName={shopDisplayName(shop)}
    />
  );
}
