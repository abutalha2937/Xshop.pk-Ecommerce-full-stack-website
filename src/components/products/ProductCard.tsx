import Link from "next/link";
import Image from "next/image";
import { formatPKR, discountPct, isVideoUrl } from "@/lib/utils";
import ProductActions from "./ProductActions";

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  brand?: { name: string } | null;
  category?: { name: string } | null;
  price: number;
  compareAtPrice: number | null;
  ratingAvg: number | null;
  ratingCount: number;
  stock: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  images: { url: string; alt: string | null }[];
};

export default function ProductCard({
  product,
  wishlisted = false,
}: {
  product: ProductCardData;
  wishlisted?: boolean;
}) {
  const img = product.images[0]?.url;
  // Second gallery image swaps in on hover — skip videos for the hover frame.
  const hoverImg = product.images.slice(1).find((i) => !isVideoUrl(i.url));
  const pct = discountPct(product.price, product.compareAtPrice);
  const badge = pct > 0 ? `-${pct}%` : product.isNewArrival ? "NEW" : product.isBestSeller ? "BEST SELLER" : null;

  return (
    <div className="group bg-white border border-brand-border rounded-2xl overflow-hidden hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div className="relative">
        <Link href={`/product/${product.slug}`} className="block">
          <div className="relative w-full aspect-square bg-brand-surface overflow-hidden">
            {img && isVideoUrl(img) && (
              <video
                src={img}
                muted
                playsInline
                preload="metadata"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            )}
            {img && !isVideoUrl(img) && (
              <Image
                src={img}
                alt={product.images[0]?.alt ?? product.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                quality={85}
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            )}
            {hoverImg && (
              <Image
                src={hoverImg.url}
                alt={hoverImg.alt ?? `${product.title} — alternate view`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                quality={85}
                className="object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
              />
            )}
            {badge && (
              <span className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg text-[10px] font-extrabold text-white ${pct > 0 ? "bg-brand-red" : "bg-brand-graphite"}`}>
                {badge}
              </span>
            )}
            {product.stock <= 0 && (
              <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-xs font-extrabold text-brand-graphite">
                Sold Out
              </span>
            )}
          </div>
        </Link>
        <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <ProductActions productId={product.id} slug={product.slug} compact initialWishlisted={wishlisted} />
        </div>
      </div>

      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
          {product.brand?.name ?? "XSHOP.PK"} • {product.category?.name}
        </p>
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-bold text-xs sm:text-sm text-brand-graphite hover:text-brand-red cursor-pointer line-clamp-2 leading-snug transition min-h-[2.4em] mt-1">
            {product.title}
          </h3>
        </Link>
        <p className="text-[11px] text-gray-500 line-clamp-1 mt-1">{product.ratingAvg ? `${product.ratingAvg}★ (${product.ratingCount})` : ""}</p>
        <div className="mt-auto pt-2 flex items-baseline gap-2 flex-wrap">
          <span className="text-base sm:text-lg font-extrabold text-brand-graphite">{formatPKR(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-gray-400 line-through">{formatPKR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
