import { Suspense } from "react";
import ShopListing, { parseShopParams } from "@/components/shop/ShopListing";

export const metadata = { title: "Shop All Products" };

export default function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<div className="max-w-[1920px] mx-auto px-4 py-16 text-center text-gray-500">Loading productsâ€¦</div>}>
      <ShopResults searchParams={searchParams} />
    </Suspense>
  );
}

async function ShopResults({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseShopParams(await searchParams);
  return <ShopListing params={params} basePath="/shop" />;
}
