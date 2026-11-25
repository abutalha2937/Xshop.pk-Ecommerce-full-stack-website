import Link from "next/link";
import { Users, Truck, ShieldCheck, Banknote, Play } from "lucide-react";
import { prisma } from "@/lib/db";
import ProductCard, { type ProductCardData } from "@/components/products/ProductCard";
import HeroCarousel, { type HeroSlideData } from "./HeroCarousel";
import { getWishlistIds } from "@/features/wishlist/actions";

const productInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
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
      <Link href="/shop" className="text-xs sm:text-sm font-bold hover:text-brand-red">View All â†’</Link>
    }>
      <div className="flex lg:grid lg:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-2">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="group shrink-0 w-36 sm:w-44 lg:w-auto bg-brand-surface hover:bg-brand-graphite border border-brand-border rounded-3xl p-3 text-center transition-all duration-200 flex flex-col items-center justify-between"
          >
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-white mb-2.5 border-2 border-white shadow-sm group-hover:border-brand-red transition">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={catImages[c.id] ?? ""} alt={c.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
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

async function ProductGridSection({ where, title, subtitle, eyebrow, viewAll }: {
  where: object; title: string; subtitle?: string | null; eyebrow?: string; viewAll?: string;
}) {
  const products = await productGrid(where);
  const wishIds = await getWishlistIds();
  if (products.length === 0) return null;
  return (
    <SectionShell eyebrow={eyebrow} title={title} subtitle={subtitle} action={viewAll ? (
      <Link href={viewAll} className="self-start sm:self-auto px-4 py-2 rounded-xl bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold transition">
        View All Products â†’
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
    { icon: Users, title: "50,000+ Satisfied Customers", sub: "4.8â˜… verified rating across Pakistan" },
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

async function ReelsSection({ config }: { config: unknown }) {
  const cfg = (config ?? {}) as { reels?: { id: string; creator: string; city: string; title: string; views: string; productId: number; thumb: string; quote: string }[] };
  const reels = cfg.reels ?? [];
  if (reels.length === 0) return null;
  return (
    <SectionShell eyebrow="As Seen On" title="Influencer Reviews">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
        {reels.map((r) => (
          <Link key={r.id} href="/shop" className="group shrink-0 w-44 sm:w-52">
            <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden bg-brand-graphite">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.thumb} alt={r.title} loading="lazy" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition duration-300" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute top-2.5 left-2.5 px-2 py-1 rounded-lg bg-black/60 text-white text-[10px] font-bold flex items-center gap-1">
                <Play className="w-3 h-3 fill-current" /> {r.views}
              </div>
              <div className="absolute bottom-0 p-3.5 text-white">
                <p className="text-[10px] font-bold text-gray-300">{r.creator} â€¢ {r.city}</p>
                <p className="text-xs font-extrabold leading-snug mt-0.5 line-clamp-2">{r.title}</p>
                <p className="text-[10px] text-gray-300 mt-1 line-clamp-2 italic">â€œ{r.quote}â€</p>
              </div>
            </div>
          </Link>
        ))}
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
    <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-4">
      <div className="bg-brand-red rounded-3xl p-6 sm:p-10 text-white text-center relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-white/10" />
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl relative">{title || "Get VIP Drop Alerts"}</h2>
        <p className="text-sm text-white/80 mt-2 relative">{subtitle || "Be the first to know about new launches, flash sales and members-only discounts."}</p>
        <form action="/api/newsletter" method="post" className="mt-5 flex max-w-md mx-auto gap-2 relative">
          <input type="email" name="email" required placeholder="Your email address" className="flex-1 px-4 py-3 rounded-xl text-sm text-brand-graphite focus:outline-none" />
          <button className="px-5 py-3 bg-brand-graphite hover:bg-black text-white text-sm font-extrabold rounded-xl transition">Join</button>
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
