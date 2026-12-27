import { getPublicProducts, getShopInfo } from '@/lib/seo';
import { HomeView } from '@/components/shop/home-view';

// The home page is built on the server, so customers and search engines see the
// full collection at once. It is refreshed every 60 seconds.
export const revalidate = 60;

export default async function HomePage() {
  const [shop, list] = await Promise.all([
    getShopInfo(),
    getPublicProducts('?limit=60&sort=newest'),
  ]);

  return <HomeView shop={shop} products={list?.items ?? []} />;
}
