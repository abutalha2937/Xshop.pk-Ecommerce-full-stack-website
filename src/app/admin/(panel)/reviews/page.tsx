import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import ReviewModerateButtons from "@/components/admin/ReviewModerateButtons";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin("reviews");
  const sp = await searchParams;
  const status = sp.status ?? "pending";
  const reviews = await prisma.review.findMany({
    where: { status },
    include: { product: { select: { title: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const counts = await prisma.review.groupBy({ by: ["status"], _count: true });
  const countMap = Object.fromEntries(counts.map((c) => [c.status, c._count]));

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl">Reviews Moderation</h1>
      <div className="flex gap-2">
        {["pending", "approved", "rejected"].map((s) => (
          <a key={s} href={`/admin/reviews?status=${s}`} className={`px-4 py-2 rounded-xl text-xs font-extrabold capitalize ${status === s ? "bg-brand-graphite text-white" : "bg-white border border-brand-border"}`}>
            {s} ({countMap[s] ?? 0})
          </a>
        ))}
      </div>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className="bg-white border border-brand-border rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div>
                <p className="text-sm font-extrabold">{r.name} • {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                <p className="text-[11px] text-gray-500">{r.product.title} • {r.createdAt.toLocaleDateString("en-PK")}</p>
              </div>
              <ReviewModerateButtons id={r.id} status={r.status} />
            </div>
            {r.title && <p className="text-sm font-bold">{r.title}</p>}
            {r.comment && <p className="text-sm text-gray-600 mt-1">{r.comment}</p>}
          </div>
        ))}
        {reviews.length === 0 && <p className="text-sm text-gray-500 bg-white border border-brand-border rounded-2xl p-8 text-center">No {status} reviews</p>}
      </div>
    </div>
  );
}
