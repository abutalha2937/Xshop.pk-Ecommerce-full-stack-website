import Link from "next/link";
import { prisma } from "@/lib/db";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "All Collections" };

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "published" } } } } },
  });
  const prods = await prisma.product.findMany({
    where: { status: "published", categoryId: { in: categories.map((c) => c.id) } },
    select: { categoryId: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } },
  });
  const imgFor: Record<string, string> = {};
  for (const p of prods) {
    if (p.categoryId && p.images[0] && !imgFor[p.categoryId]) imgFor[p.categoryId] = p.images[0].url;
  }

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display font-extrabold text-3xl mb-2">Shop By Collection</h1>
      <p className="text-sm text-gray-500 mb-8">{categories.length} collections of certified Pakistani tech gear</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
        {categories.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="group bg-white border border-brand-border rounded-3xl overflow-hidden hover:shadow-card-hover transition">
            <div className="aspect-[4/3] bg-brand-surface overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgFor[c.id] ?? ""} alt={c.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div>
                <h2 className="font-display font-extrabold text-base group-hover:text-brand-red transition">{c.name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{c._count.products} products</p>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-brand-red group-hover:translate-x-1 transition" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
