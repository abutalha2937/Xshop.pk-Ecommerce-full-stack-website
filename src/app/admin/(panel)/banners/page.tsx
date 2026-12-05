import { prisma } from "@/lib/db";
import HeroSlideManager from "@/components/admin/HeroSlideManager";
import BannerManager from "@/components/admin/BannerManager";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Banners & Hero" };

export default async function AdminBannersPage() {
  await requireAdmin("banners");
  const [slides, banners] = await Promise.all([
    prisma.heroSlide.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] }),
  ]);
  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="font-display font-extrabold text-2xl">Banners &amp; Hero Slides</h1>
      <section className="bg-white border border-brand-border rounded-3xl p-6">
        <h2 className="font-display font-extrabold mb-1">Homepage Hero Carousel</h2>
        <p className="text-xs text-gray-500 mb-4">Slides shown at the top of the storefront.</p>
        <HeroSlideManager slides={slides} />
      </section>
      <section className="bg-white border border-brand-border rounded-3xl p-6">
        <h2 className="font-display font-extrabold mb-1">Promotional Banners</h2>
        <p className="text-xs text-gray-500 mb-4">Image banners by placement (home top/mid/bottom, category, checkout).</p>
        <BannerManager banners={banners} />
      </section>
    </div>
  );
}
