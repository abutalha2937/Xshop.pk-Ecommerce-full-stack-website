import { Suspense } from "react";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { findRedirect } from "@/lib/redirects";
import ShopListing, { parseShopParams } from "@/components/shop/ShopListing";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  return { title: cat?.seoTitle ?? cat?.name ?? "Category", description: cat?.seoDesc ?? cat?.description ?? undefined };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  if (!cat || !cat.isActive) {
    const r = await findRedirect(`/category/${slug}`);
    if (r) r.permanent ? permanentRedirect(r.to) : redirect(r.to);
    notFound();
  }

  return (
    <Suspense fallback={<div className="max-w-[1920px] mx-auto px-4 py-16 text-center text-gray-500">Loading…</div>}>
      <ShopListing
        params={parseShopParams(await searchParams)}
        basePath={`/category/${slug}`}
        fixedCategory={{ slug: cat.slug, name: cat.name, description: cat.description }}
      />
    </Suspense>
  );
}
