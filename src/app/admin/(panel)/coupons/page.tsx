import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import CouponForm from "@/components/admin/CouponForm";
import CouponDeleteButton from "@/components/admin/CouponDeleteButton";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Coupons" };

export default async function AdminCouponsPage() {
  await requireAdmin("coupons");
  const coupons = await prisma.coupon.findMany({ orderBy: { code: "asc" } });
  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl">Coupons &amp; Promo Codes</h1>
      <CouponForm />
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
            <tr><th className="py-3 px-4">Code</th><th className="py-3 px-4">Discount</th><th className="py-3 px-4">Min Order</th><th className="py-3 px-4">Max Disc.</th><th className="py-3 px-4">Used</th><th className="py-3 px-4">Limit</th><th className="py-3 px-4">Active</th><th className="py-3 px-4">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-brand-surface/50">
                <td className="py-3 px-4 font-extrabold">{c.code}</td>
                <td className="py-3 px-4 font-bold">{c.type === "percent" ? `${c.value}%` : c.type === "free_shipping" ? "Free shipping" : formatPKR(c.value)}</td>
                <td className="py-3 px-4">{formatPKR(c.minOrder)}</td>
                <td className="py-3 px-4">{c.maxDiscount ? formatPKR(c.maxDiscount) : "—"}</td>
                <td className="py-3 px-4 font-bold">{c.usedCount}</td>
                <td className="py-3 px-4">{c.usageLimit ?? "∞"}</td>
                <td className="py-3 px-4">{c.isActive ? "✓" : "—"}</td>
                <td className="py-3 px-4"><CouponDeleteButton id={c.id} /></td>
              </tr>
            ))}
            {coupons.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-gray-400">No coupons yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
