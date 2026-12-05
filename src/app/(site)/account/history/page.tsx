import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { History, X } from "lucide-react";
import { formatPKR } from "@/lib/utils";
import { removeRecentlyViewedAction } from "@/features/account/actions";

export const metadata = { title: "Recently Viewed" };

export default async function HistoryPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const items = await prisma.recentlyViewed.findMany({
    where: { customerId: customer.id },
    include: { product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
    orderBy: { viewedAt: "desc" },
    take: 20,
  });

  return (
    <div className="space-y-5">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <History className="w-6 h-6 text-brand-red" /> Recently Viewed
        <span className="text-sm font-bold text-gray-400">({items.length})</span>
      </h1>
      {items.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <History className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">Nothing viewed yet</p>
          <p className="text-xs text-gray-500 mt-1">Products you browse will appear here.</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {items.map((i) => (
            <div key={i.id} className="bg-white border border-brand-border rounded-2xl overflow-hidden relative group">
              <Link href={`/product/${i.product.slug}`} className="block aspect-square bg-brand-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.product.images[0] && <img src={i.product.images[0].url} alt={i.product.title} className="w-full h-full object-cover" />}
              </Link>
              <div className="p-3">
                <Link href={`/product/${i.product.slug}`} className="text-xs font-bold line-clamp-2 hover:text-brand-red">{i.product.title}</Link>
                <p className="text-sm font-extrabold mt-1">{formatPKR(i.product.price)}</p>
                <p className={`text-[10px] font-bold mt-0.5 ${i.product.stock > 0 ? "text-emerald-600" : "text-red-500"}`}>{i.product.stock > 0 ? "In stock" : "Out of stock"}</p>
              </div>
              <form action={async () => { "use server"; await removeRecentlyViewedAction(i.id); }} className="absolute top-2 right-2">
                <button className="w-7 h-7 rounded-lg bg-white/90 border border-brand-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition hover:text-brand-red"><X className="w-3.5 h-3.5" /></button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
