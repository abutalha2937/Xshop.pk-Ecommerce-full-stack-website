import Link from "next/link";
import Image from "next/image";
import { Users, Truck, ShieldCheck, Banknote } from "lucide-react";
import { prisma } from "@/lib/db";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";
import HeroCarousel, { type HeroSlideData } from "./HeroCarousel";
import ReelVideo from "./ReelVideo";
import { getWishlistIds } from "@/features/wishlist/actions";

const productInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 2 },
  brand: true,
  category: true,
} as const;

async function productGrid(where: object, take = 8) {
  return prisma.product.findMany({
    where: { status: "published", ...where },
    include: productInclude,
    orderBy: { createdAt: "desc" },
    take,
  });
}

function SectionShell({
  eyebrow,
  title,
  subtitle,
  action,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string | null;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          {eyebrow && <span className="text-xs font-extrabold uppercase tracking-wider text-brand-red">{eyebrow}</span>}
          <h2 className="font-display font-extrabold text-xl sm:text-3xl">{title}</h2>
          {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

async function CollectionsSection() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "published" } } } } },
  });
  // first product image per category
  const catImages: Record<string, string> = {};
  const prods = await prisma.product.findMany({
    where: { status: "published", categoryId: { in: categories.map((c) => c.id) } },
    select: { categoryId: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } },
  });
  for (const p of prods) {
    if (p.categoryId && p.images[0] && !catImages[p.categoryId]) catImages[p.categoryId] = p.images[0].url;
  }

  return (
    <SectionShell eyebrow="Main Collections" title="Shop By Collection" action={
      <Link href="/shop" className="text-xs sm:text-sm font-bold hover:text-brand-red">View All →</Link>
    }>
      <div className="flex lg:grid lg:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-2">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="group shrink-0 w-36 sm:w-44 lg:w-auto bg-brand-surface hover:bg-brand-graphite border border-brand-border rounded-3xl p-3 text-center transition-all duration-200 flex flex-col items-center justify-between"
          >
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-white mb-2.5 border-2 border-white shadow-sm group-hover:border-brand-red transition">
              {catImages[c.id] && (
                <Image src={catImages[c.id]} alt={c.name} fill sizes="112px" className="object-cover group-hover:scale-105 transition-transform duration-300" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm group-hover:text-white leading-snug line-clamp-2 min-h-[2.2em]">{c.name}</h3>
              <span className="text-[10px] sm:text-[11px] text-gray-500 group-hover:text-gray-300">{c._count.products} Products</span>
            </div>
          </Link>
        ))}
      </div>
    </SectionShell>
  );
}

async function ProductGridSection({ where, title, subtitle, eyebrow, viewAll, take }: {
  where: object; title: string; subtitle?: string | null; eyebrow?: string; viewAll?: string; take?: number;
}) {
  const products = await productGrid(where, take);
  const wishIds = await getWishlistIds();
  if (products.length === 0) return null;
  return (
    <SectionShell eyebrow={eyebrow} title={title} subtitle={subtitle} action={viewAll ? (
      <Link href={viewAll} className="self-start sm:self-auto px-4 py-2 rounded-xl bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold transition">
        View All Products →
      </Link>
    ) : undefined}>
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p as ProductCardData} wishlisted={wishIds.includes(p.id)} />
        ))}
      </div>
    </SectionShell>
  );
}

function TrustSection() {
  const items = [
    { icon: Users, title: "50,000+ Satisfied Customers", sub: "4.8★ verified rating across Pakistan" },
    { icon: Truck, title: "Free Shipping Nationwide", sub: "On all orders above Rs. 3,000" },
    { icon: ShieldCheck, title: "Certified Original Tech", sub: "7-day instant replacement warranty" },
    { icon: Banknote, title: "Cash On Delivery", sub: "Order Now, Pay at Your Door" },
  ];
  return (
    <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
      <div className="bg-brand-graphite text-white rounded-3xl p-5 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {items.map((it) => (
          <div key={it.title} className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-brand-red text-white flex items-center justify-center shrink-0">
              <it.icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-sm sm:text-base">{it.title}</h3>
              <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5">{it.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export async function ReelsSection({ config }: { config: unknown }) {
  const cfg = (config ?? {}) as { reels?: { id: string; creator: string; city: string; title: string; views: string; productId: number; thumb: string; quote: string; video?: string }[] };
  // Per-product review reels (admin → product → Review Reels) join the
  // configured reels so the homepage shows every reel the store owns.
  const productReels = await prisma.productReel.findMany({
    orderBy: [{ productId: "asc" }, { sortOrder: "asc" }],
    include: { product: { select: { title: true } } },
  });
  const reels = [
    ...(cfg.reels ?? []),
    ...productReels.map((r) => ({
      id: r.id,
      creator: r.creator ?? r.product.title,
      city: r.city ?? "",
      title: r.title ?? r.product.title,
      views: "",
      productId: 0,
      thumb: r.poster ?? "",
      quote: "",
      video: r.video,
    })),
  ];
  if (reels.length === 0) return null;
  return (
    <SectionShell eyebrow="As Seen On" title="Influencer Reviews">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
        {reels.map((r) =>
          r.video ? (
            <div key={r.id} className="shrink-0 w-44 sm:w-52">
              <ReelVideo src={r.video} poster={r.thumb} title={r.title} />
            </div>
          ) : (
            <div key={r.id} className="shrink-0 w-44 sm:w-52">
              <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden bg-brand-graphite">
                <Image src={r.thumb} alt={r.title} fill sizes="(max-width: 640px) 176px, 208px" className="object-cover" />
              </div>
            </div>
          ),
        )}
      </div>
    </SectionShell>
  );
}

async function FaqSection() {
  const faqs = await prisma.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  if (faqs.length === 0) return null;
  return (
    <SectionShell title="Frequently Asked Questions">
      <div className="max-w-3xl mx-auto space-y-3">
        {faqs.map((f) => (
          <details key={f.id} className="group bg-brand-surface border border-brand-border rounded-2xl px-5 py-4 open:bg-white">
            <summary className="font-extrabold text-sm cursor-pointer list-none flex items-center justify-between">
              {f.question}
              <span className="text-brand-red text-lg leading-none group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">{f.answer}</p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}

async function NewsletterSection({ title, subtitle }: { title?: string | null; subtitle?: string | null }) {
  return (
    <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-4">
      <div className="bg-brand-red rounded-2xl px-5 py-4 sm:px-7 sm:py-5 text-white relative overflow-hidden flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
        <div className="absolute -left-8 -bottom-8 w-24 h-24 rounded-full bg-white/10" />
        <div className="relative flex-1 text-center sm:text-left">
          <h2 className="font-display font-extrabold text-lg sm:text-xl leading-tight">{title || "Get VIP Drop Alerts"}</h2>
          <p className="text-xs text-white/80 mt-0.5">{subtitle || "Be the first to know about new launches, flash sales and members-only discounts."}</p>
        </div>
        <form action="/api/newsletter" method="post" className="relative flex w-full sm:w-auto sm:min-w-[340px] gap-2">
          <input type="email" name="email" required placeholder="Your email address" className="flex-1 px-3.5 py-2.5 rounded-xl text-sm text-brand-graphite focus:outline-none" />
          <button className="px-4 py-2.5 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl transition shrink-0">Join</button>
        </form>
      </div>
    </section>
  );
}

export default async function HomeSections() {
  const sections = await prisma.homepageSection.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  const slides = await prisma.heroSlide.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  const [categories, slideProducts] = await Promise.all([
    prisma.category.findMany({ select: { name: true, slug: true } }),
    prisma.product.findMany({
      where: { id: { in: slides.map((s) => s.productId).filter((x): x is string => !!x) } },
      select: { id: true, slug: true },
    }),
  ]);
  const productSlugById = new Map(slideProducts.map((p) => [p.id, p.slug]));

  const categorySlugByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.slug]));
  const resolveCta = (link: string | null): string => {
    if (!link) return "/shop";
    if (link.startsWith("/") || link.startsWith("http")) return link;
    const slug = categorySlugByName.get(link.toLowerCase());
    return slug ? `/category/${slug}` : "/shop";
  };

  const heroData: HeroSlideData[] = slides.map((s) => ({
    id: s.id,
    eyebrow: s.eyebrow,
    title: s.title,
    subtitle: s.subtitle,
    image: s.image,
    priceTag: s.priceTag,
    itemLabel: s.itemLabel,
    ctaText: s.ctaText,
    ctaLink: resolveCta(s.ctaLink),
    productSlug: s.productId ? productSlugById.get(s.productId) ?? null : null,
  }));

  const rendered = await Promise.all(
    sections.map(async (section) => {
      switch (section.type) {
        case "hero":
          return <HeroCarousel key={section.id} slides={heroData} />;
        case "collections":
          return <CollectionsSection key={section.id} />;
        case "new_arrivals":
          return (
            <ProductGridSection
              key={section.id}
              eyebrow="Fresh Drops"
              title={section.title || "New Arrivals"}
              subtitle={section.subtitle || "Upgrade Your Lifestyle with Our Newest Must-Haves"}
              where={{ isNewArrival: true }}
              viewAll="/shop?sort=newest"
            />
          );
        case "trust":
          return <TrustSection key={section.id} />;
        case "best_sellers":
          return (
            <ProductGridSection
              key={section.id}
              eyebrow="Customer Favorites"
              title={section.title || "Best Sellers"}
              subtitle={section.subtitle}
              where={{ isBestSeller: true }}
              take={4}
              viewAll="/shop?sort=popular"
            />
          );
        case "reels":
          return <ReelsSection key={section.id} config={section.config} />;
        case "faq":
          return <FaqSection key={section.id} />;
        case "newsletter":
          return <NewsletterSection key={section.id} title={section.title ?? undefined} subtitle={section.subtitle ?? undefined} />;
        default:
          return null;
      }
    })
  );

  return <div className="page-animate">{rendered}</div>;
}
