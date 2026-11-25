import { Suspense } from "react";
import ShopListing, { parseShopParams } from "@/components/shop/ShopListing";

export const metadata = { title: "Search" };

export default function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<div className="max-w-[1920px] mx-auto px-4 py-16 text-center text-gray-500">Searchingâ€¦</div>}>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchResults({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseShopParams(await searchParams);
  return <ShopListing params={{ ...params, q: params.q }} basePath="/search" />;
}
