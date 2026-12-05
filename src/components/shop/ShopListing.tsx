import Link from "next/link";
import { prisma } from "@/lib/db";
import { getBoolSetting } from "@/lib/settings";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";
import { getWishlistIds } from "@/features/wishlist/actions";
import ShopFilters from "./ShopFilters";
import type { Prisma } from "@prisma/client";

const PAGE_SIZE = 24;

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ isFeatured: "desc" }, { isBestSeller: "desc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
  popular: [{ ratingCount: "desc" }],
  "price-asc": [{ price: "asc" }],
  "price-desc": [{ price: "desc" }],
  rating: [{ ratingAvg: "desc" }],
};

export type ShopParams = {
  category?: string;
  q?: string;
  min?: number;
  max?: number;
  stock?: boolean;
  sale?: boolean;
  rating?: number;
  sort?: string;
  page?: number;
};

export function parseShopParams(sp: Record<string, string | string[] | undefined>): ShopParams {
  const get = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  return {
    category: get("category"),
    q: get("q")?.trim(),
    min: get("min") ? Number(get("min")) : undefined,
    max: get("max") ? Number(get("max")) : undefined,
    stock: get("stock") === "1",
    sale: get("sale") === "1",
    rating: get("rating") ? Number(get("rating")) : 0,
    sort: get("sort") ?? "featured",
    page: Math.max(1, Number(get("page") ?? 1) || 1),
  };
}

export default async function ShopListing({
  params,
  basePath = "/shop",
  fixedCategory,
}: {
  params: ShopParams;
  basePath?: string;
  fixedCategory?: { slug: string; name: string; description: string | null };
}) {
  const { q, min: minPrice, max: maxPrice, stock: inStock, sale: onSale, rating: minRating, sort, page } = params;
  const categorySlug = fixedCategory?.slug ?? params.category;

  const where: Prisma.ProductWhereInput = { status: "published" };
  if (categorySlug && categorySlug !== "all") {
    // Accept either the category slug or its display name (menu links use names)
    const cat = await prisma.category.findFirst({
      where: {
        isActive: true,
        OR: [{ slug: categorySlug }, { name: { equals: categorySlug } }],
      },
    });
    if (cat) {
      const childIds = (await prisma.category.findMany({ where: { parentId: cat.id }, select: { id: true } })).map((c) => c.id);
      where.categoryId = { in: [cat.id, ...childIds] };
    }
  }
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { shortDesc: { contains: q } },
      { sku: { contains: q } },
      { brand: { name: { contains: q } } },
    ];
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }
  if (inStock) where.stock = { gt: 0 };
  if (onSale) where.isOnSale = true;
  if (minRating && minRating > 0) where.ratingAvg = { gte: minRating };

  const [total, products, categories, wishIds, showFilters] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { images: { orderBy: { sortOrder: "asc" }, take: 2 }, brand: true, category: true },
      orderBy: SORTS[sort ?? "featured"] ?? SORTS.featured,
      skip: ((page ?? 1) - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" } }),
    getWishlistIds(),
    getBoolSetting("shopFiltersEnabled", true),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  const buildQuery = (overrides: Record<string, string | number | undefined>) => {
    const paramsObj = new URLSearchParams();
    const base: Record<string, string | number | undefined> = {
      category: fixedCategory ? undefined : categorySlug,
      q, min: minPrice, max: maxPrice,
      stock: inStock ? 1 : undefined, sale: onSale ? 1 : undefined,
      rating: minRating || undefined, sort: sort !== "featured" ? sort : undefined,
      ...overrides,
    };
    for (const [k, v] of Object.entries(base)) if (v !== undefined && v !== "") paramsObj.set(k, String(v));
    const s = paramsObj.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };

  const heading = fixedCategory?.name ?? (q ? `Search: ${q}` : categorySlug && categorySlug !== "all" ? categorySlug : "All XSHOP.PK Products");
  const description = fixedCategory?.description ?? null;

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border">
        <div>
          <div className="text-xs text-gray-500 font-medium mb-1">
            <Link href="/" className="hover:text-brand-red">Home</Link> / <span className="text-brand-graphite font-bold">{heading}</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl capitalize">{heading}</h1>
          {description && <p className="text-sm text-gray-500 mt-1 max-w-2xl">{description}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm text-gray-500 font-semibold">{total} products</span>
          <form method="get" action={basePath} className="flex items-center gap-2">
            {fixedCategory ? null : categorySlug && <input type="hidden" name="category" value={categorySlug} />}
            {q && <input type="hidden" name="q" value={q} />}
            {minPrice !== undefined && <input type="hidden" name="min" value={minPrice} />}
            {maxPrice !== undefined && <input type="hidden" name="max" value={maxPrice} />}
            {inStock && <input type="hidden" name="stock" value="1" />}
            {onSale && <input type="hidden" name="sale" value="1" />}
            {minRating ? <input type="hidden" name="rating" value={minRating} /> : null}
            <select name="sort" defaultValue={sort ?? "featured"} className="bg-brand-surface border border-brand-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold">
              <option value="featured">Sort: Featured</option>
              <option value="newest">Newest</option>
              <option value="popular">Best Selling</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
            <button type="submit" className="px-3 py-2.5 bg-brand-graphite text-white text-xs font-bold rounded-xl">Go</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        {showFilters && (
          <aside className="lg:col-span-3">
            <ShopFilters
              categories={categories}
              current={{
                category: fixedCategory ? undefined : categorySlug,
                min: minPrice, max: maxPrice, stock: inStock, sale: onSale,
                rating: minRating || undefined, sort: sort !== "featured" ? sort : undefined, q,
              }}
            />
          </aside>
        )}

        <div className={showFilters ? "lg:col-span-9" : "lg:col-span-12"}>
          {products.length === 0 ? (
            <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
              <p className="font-extrabold text-lg">No products match your selected filters</p>
              <Link href={basePath} className="mt-4 inline-block px-5 py-2.5 bg-brand-graphite text-white text-xs font-bold rounded-xl">Reset All Filters</Link>
            </div>
          ) : (
            <>
              <div className={`grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-5 ${showFilters ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
                {products.map((p) => (
                  <ProductCard key={p.id} product={p as ProductCardData} wishlisted={wishIds.includes(p.id)} />
                ))}
              </div>
              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                    <Link
                      key={n}
                      href={buildQuery({ page: n === 1 ? undefined : n })}
                      className={`w-10 h-10 rounded-xl text-sm font-extrabold flex items-center justify-center transition ${
                        n === (page ?? 1) ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border hover:border-brand-graphite"
                      }`}
                    >
                      {n}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
