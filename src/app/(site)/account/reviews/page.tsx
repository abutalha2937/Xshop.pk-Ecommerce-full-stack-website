import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { Star } from "lucide-react";
import ReviewForm from "@/components/account/ReviewForm";

export const metadata = { title: "My Reviews" };

export default async function ReviewsPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const [myReviews, deliveredItems] = await Promise.all([
    prisma.review.findMany({
      where: { customerId: customer.id },
      include: { product: { select: { title: true, slug: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.orderItem.findMany({
      where: { order: { customerId: customer.id, status: "delivered" } },
      include: { product: { select: { id: true, title: true, slug: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
      distinct: ["productId"],
    }),
  ]);
  const reviewedIds = new Set(myReviews.map((r) => r.productId));
  const pending = deliveredItems.filter((i) => !reviewedIds.has(i.productId));

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <Star className="w-6 h-6 text-brand-red" /> My Reviews
      </h1>

      {pending.length > 0 && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-extrabold text-sm mb-1">Rate Your Purchases</h2>
          <p className="text-xs text-gray-500 mb-4">Verified purchase reviews help other customers.</p>
          <div className="space-y-4">
            {pending.map((i) => (
              <div key={i.id} className="flex items-start gap-3 p-3 rounded-2xl bg-brand-surface/50">
                <Link href={`/product/${i.product.slug}`} className="w-12 h-12 rounded-xl bg-white border border-brand-border overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.product.images[0] && <img src={i.product.images[0].url} alt={i.product.title} className="w-full h-full object-cover" />}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${i.product.slug}`} className="text-sm font-bold hover:text-brand-red line-clamp-1">{i.product.title}</Link>
                  <ReviewForm productId={i.productId} defaultName={customer.name} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {myReviews.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <Star className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">No reviews yet</p>
          <p className="text-xs text-gray-500 mt-1">Buy a product and share your experience after delivery.</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Shop Now</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {myReviews.map((r) => (
            <div key={r.id} className="bg-white border border-brand-border rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <Link href={`/product/${r.product.slug}`} className="text-sm font-bold hover:text-brand-red">{r.product.title}</Link>
                <div className="flex items-center gap-2">
                  <span className="text-amber-500 text-sm">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold capitalize ${r.status === "approved" ? "bg-emerald-100 text-emerald-700" : r.status === "rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>{r.status}</span>
                </div>
              </div>
              {r.title && <p className="text-sm font-bold mt-1.5">{r.title}</p>}
              <p className="text-xs text-gray-600 mt-1">{r.comment}</p>
              <p className="text-[10px] text-gray-400 mt-1.5">{r.createdAt.toLocaleDateString("en-PK")}{r.status === "pending" ? " — awaiting moderation" : ""}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
