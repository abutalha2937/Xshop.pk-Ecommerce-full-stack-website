import Link from "next/link";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { findRedirect } from "@/lib/redirects";
import { formatPKR, discountPct } from "@/lib/utils";
import ProductGallery from "@/components/products/ProductGallery";
import RecentlyViewedTracker from "@/components/account/RecentlyViewedTracker";
import FeatureStrip from "@/components/products/FeatureStrip";
import PurchasePanel from "@/components/products/PurchasePanel";
import DeliveryBox from "@/components/products/DeliveryBox";
import ReviewForm from "@/components/products/ReviewForm";
import { ReelsSection } from "@/components/homepage/HomeSections";
import ReelVideo from "@/components/homepage/ReelVideo";
import { ViewItemTrack } from "@/components/analytics/TrackEvents";
import { getWishlistIds } from "@/features/wishlist/actions";
import { getSettings } from "@/lib/settings";
import { Star } from "lucide-react";

// Store-wide feature cards generated via the mockup pipeline — shown on every product page.
const STORE_FEATURE_CARDS = [
  "/uploads/store-feature-1.webp",
  "/uploads/store-feature-2.webp",
  "/uploads/store-feature-3.webp",
  "/uploads/store-feature-4.webp",
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await prisma.product.findUnique({ where: { slug }, include: { images: { take: 1 } } });
  if (!p) return { title: "Product not found" };
  return {
    title: p.seoTitle ?? p.title,
    description: p.seoDesc ?? p.shortDesc ?? (p.description ?? "").slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { images: p.images[0]?.url ? [p.images[0].url] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      reels: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true }, orderBy: { name: "asc" } },
      brand: true,
      category: true,
      reviews: { where: { status: "approved" }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!product || product.status !== "published") {
    const r = await findRedirect(`/product/${slug}`);
    if (r) r.permanent ? permanentRedirect(r.to) : redirect(r.to);
    notFound();
  }

  const [cities, wishIds, reelsSection, settings] = await Promise.all([
    prisma.city.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 12 }),
    getWishlistIds(),
    prisma.homepageSection.findFirst({ where: { type: "reels", isActive: true } }),
    getSettings(),
  ]);

  const images = product.images.map((i) => i.url);
  const galleryImages = product.images.filter((i) => !i.isHighlight).map((i) => i.url);
  const pct = discountPct(product.price, product.compareAtPrice);
  const savings = product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice - product.price : 0;
  const specs = (product.specs ?? {}) as Record<string, string>;
  const viewers = 30 + (product.id.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % 55);
  const totalStock = product.variants.length > 0
    ? product.variants.reduce((s, v) => s + v.stock, 0)
    : product.stock;
  const ratingDist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: product.reviews.filter((r) => r.rating === star).length,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: images,
    description: product.shortDesc ?? (product.description ?? "").slice(0, 300),
    sku: product.sku ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "PKR",
      availability: totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    aggregateRating: product.ratingCount > 0 ? {
      "@type": "AggregateRating",
      ratingValue: product.ratingAvg ?? 0,
      reviewCount: product.ratingCount,
    } : undefined,
  };

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://xshop.pk";
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: base },
      ...(product.category ? [
        { "@type": "ListItem", position: 2, name: product.category.name, item: `${base}/category/${product.category.slug}` },
        { "@type": "ListItem", position: 3, name: product.title, item: `${base}/product/${product.slug}` },
      ] : [
        { "@type": "ListItem", position: 2, name: product.title, item: `${base}/product/${product.slug}` },
      ]),
    ],
  };

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 pb-28 lg:pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }} />
      <ViewItemTrack item={{ id: product.id, name: product.title, price: product.price }} />
      <RecentlyViewedTracker productId={product.id} />

      <nav className="text-xs text-gray-500 font-medium mb-6">
        <Link href="/" className="hover:text-brand-red">Home</Link>
        {" / "}
        {product.category && (
          <>
            <Link href={`/category/${product.category.slug}`} className="hover:text-brand-red">{product.category.name}</Link>
            {" / "}
          </>
        )}
        <span className="text-brand-graphite font-bold">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-7">
          <ProductGallery images={galleryImages} title={product.title} />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-red">
              {product.brand?.name ?? "XSHOP.PK"} • {product.category?.name}
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-1 leading-tight">{product.title}</h1>
            {product.shortDesc && (
              <p className="mt-2 text-sm text-gray-600 leading-relaxed">{product.shortDesc}</p>
            )}
            <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs sm:text-sm">
              <span className="text-amber-500 font-extrabold inline-flex items-center gap-1">
                <Star className="w-4 h-4 fill-current" /> {product.ratingAvg?.toFixed(1) ?? "—"}
              </span>
              <span className="text-gray-400">({product.ratingCount} reviews)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 pb-3 border-b border-brand-border">
            <span className="text-2xl sm:text-3xl font-extrabold">{formatPKR(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <>
                <span className="text-base text-gray-400 line-through">{formatPKR(product.compareAtPrice)}</span>
                {pct > 0 && <span className="px-2.5 py-1 rounded-lg bg-brand-red text-white text-xs font-extrabold">Save {pct}%</span>}
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">You save {formatPKR(savings)}</span>
              </>
            )}
          </div>

          <PurchasePanel
            productId={product.id}
            productTitle={product.title}
            productImage={images[0] ?? null}
            basePrice={product.price}
            compareAtPrice={product.compareAtPrice}
            variants={product.variants.map((v) => ({ id: v.id, name: v.name, stock: v.stock, price: v.price }))}
            maxStock={product.stock}
            outOfStock={totalStock <= 0}
            initialWishlisted={wishIds.includes(product.id)}
          />

          {/* Availability — BEME-style stock status */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold">Availability</span>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${totalStock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-brand-red"}`}>
                {totalStock > 0 ? `${totalStock > 20 ? "20+" : totalStock} in stock` : "Sold out"}
              </span>
            </div>
            <div className={`rounded-lg px-3 py-1 text-center text-[10px] font-bold ${totalStock > 0 ? "bg-emerald-500/90 text-white" : "bg-red-50 text-brand-red"}`}>
              {totalStock > 0 ? "in stock and ready to ship" : "currently unavailable"}
            </div>
            <p className="text-[10px] text-gray-500 text-center">👁 {viewers} people viewing this product</p>
          </div>

          {product.warranty && (
            <p className="text-xs text-gray-500">Warranty: <strong>{product.warranty}</strong></p>
          )}

          <DeliveryBox cities={cities.map((c) => ({ name: c.name, days: c.days, courier: c.courier }))} />
        </div>
      </div>

      {/* Store-wide feature cards — same 4 on every product page */}
      <FeatureStrip images={STORE_FEATURE_CARDS} title={settings.storeName} />

      {/* Tabs: Description / Specs / Reviews */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white border border-brand-border rounded-3xl p-6 sm:p-8">
            <h2 className="font-display font-extrabold text-lg mb-4">Description</h2>
            <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{product.description ?? ""}</div>
          </section>

          {Object.keys(specs).length > 0 && (
            <section className="bg-white border border-brand-border rounded-3xl p-6 sm:p-8">
              <h2 className="font-display font-extrabold text-lg mb-4">Technical Specifications</h2>
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(specs).map(([k, v]) => (
                    <tr key={k} className="border-b border-brand-border last:border-0">
                      <td className="py-2.5 pr-4 font-bold text-brand-graphite w-1/3">{k}</td>
                      <td className="py-2.5 text-gray-600">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="bg-white border border-brand-border rounded-3xl p-6 sm:p-8" id="reviews">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-extrabold text-lg">Customer Reviews</h2>
              <span className="text-sm font-bold text-amber-500">{product.ratingAvg?.toFixed(1)}★ ({product.ratingCount})</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
              <div className="space-y-1.5">
                {ratingDist.map(({ star, count }) => (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-bold">{star}★</span>
                    <div className="flex-1 h-2 bg-brand-border rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${product.reviews.length ? (count / product.reviews.length) * 100 : 0}%` }} />
                    </div>
                    <span className="w-8 text-right text-gray-500">{count}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                {product.reviews.length === 0 && <p className="text-sm text-gray-500">No reviews yet — be the first!</p>}
                {product.reviews.slice(0, 5).map((r) => (
                  <div key={r.id} className="border-b border-brand-border pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold">{r.name}</p>
                      <span className="text-amber-500 text-xs font-extrabold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    </div>
                    {r.title && <p className="text-xs font-bold mt-0.5">{r.title}</p>}
                    <p className="text-sm text-gray-600 mt-1">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
            <ReviewForm productId={product.id} />
          </section>
        </div>

        <aside className="space-y-4">
          <div className="bg-brand-surface border border-brand-border rounded-3xl p-6 space-y-3 text-sm">
            <h3 className="font-display font-extrabold">Need Help?</h3>
            <p className="text-gray-600 text-xs leading-relaxed">Questions about this product, bulk orders, or delivery? Our team replies fast on WhatsApp.</p>
            <a
              href={`https://wa.me/${settings.whatsappNumber ?? "923008492000"}?text=${encodeURIComponent(`Hi! I'm interested in: ${product.title}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-extrabold rounded-xl text-center transition"
            >
              Ask on WhatsApp
            </a>
            <Link href="/track-order" className="block w-full py-3 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl text-center transition">
              Track an Order
            </Link>
          </div>
        </aside>
      </div>

      {product.reels.length > 0 ? (
        <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-red">As Seen On</span>
          <h2 className="font-display font-extrabold text-xl sm:text-3xl">Influencer Reviews</h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 mt-6">
            {product.reels.map((r) => (
              <div key={r.id} className="shrink-0 w-44 sm:w-52">
                <ReelVideo src={r.video} poster={r.poster ?? undefined} title={r.title ?? product.title} />
              </div>
            ))}
          </div>
        </section>
      ) : (
        reelsSection && <ReelsSection config={reelsSection.config} />
      )}

    </div>
  );
}
