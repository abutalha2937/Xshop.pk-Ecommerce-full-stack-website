import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import Link from "next/link";
import { DraftForm, DraftRowActions } from "@/components/admin/DraftManager";

export const metadata = { title: "Draft Orders" };

export default async function AdminDraftsPage() {
  await requireAdmin("orders");
  const [drafts, products] = await Promise.all([
    prisma.draftOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { customer: { select: { name: true } } } }),
    prisma.product.findMany({ where: { status: "published" }, select: { id: true, title: true, price: true, stock: true, sku: true }, orderBy: { title: "asc" }, take: 500 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Draft Orders</h1>
        <p className="text-sm text-gray-500">Create orders manually (phone orders, walk-ins) — convert to real orders when confirmed</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                  <th className="p-3">Draft</th><th className="p-3">Customer</th><th className="p-3">Items</th>
                  <th className="p-3">Total</th><th className="p-3">Created</th><th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {drafts.map((d) => {
                  const lines = d.lines as { qty: number }[];
                  const items = lines.reduce((s, l) => s + l.qty, 0);
                  return (
                    <tr key={d.id}>
                      <td className="p-3 font-extrabold">{d.draftNumber}</td>
                      <td className="p-3">
                        <p className="font-bold">{d.name ?? "—"}</p>
                        <p className="text-[10px] text-gray-500">{d.phone}{d.city ? ` · ${d.city}` : ""}</p>
                      </td>
                      <td className="p-3">{items}</td>
                      <td className="p-3 font-extrabold">{formatPKR(d.subtotal)}</td>
                      <td className="p-3 text-gray-500 text-[10px]">{d.createdAt.toLocaleDateString("en-PK")}</td>
                      <td className="p-3">
                        {d.convertedOrderId ? (
                          <Link href={`/admin/orders/${d.convertedOrderId}`} className="text-[10px] font-extrabold text-emerald-700 hover:underline">→ Order</Link>
                        ) : (
                          <DraftRowActions draftId={d.id} />
                        )}
                      </td>
                    </tr>
                  );
                })}
                {drafts.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">No drafts — create a manual order on the right</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl p-5 h-fit">
          <h2 className="font-display font-extrabold text-sm mb-4">Create manual order</h2>
          <DraftForm products={products} />
        </div>
      </div>
    </div>
  );
}
