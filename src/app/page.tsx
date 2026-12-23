import { listProducts } from "@/lib/repo";
import { HomeShowroom } from "@/components/shop/home-showroom";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialProducts = await listProducts();
  return <HomeShowroom initialProducts={initialProducts} />;
}
