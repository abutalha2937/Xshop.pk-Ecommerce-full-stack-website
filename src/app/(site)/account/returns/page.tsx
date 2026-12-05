import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { RotateCcw } from "lucide-react";
import ReturnForm from "@/components/account/ReturnForm";

export const metadata = { title: "Returns & Exchanges" };

const STATUS_META: Record<string, string> = {
  new: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  in_transit: "bg-violet-100 text-violet-700",
  received: "bg-indigo-100 text-indigo-700",
  inspected: "bg-indigo-100 text-indigo-700",
  restocked: "bg-blue-100 text-blue-700",
  refunded: "bg-emerald-100 text-emerald-700",
  exchanged: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-200 text-gray-600",
};

export default async function ReturnsPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const [rmas, delivered] = await Promise.all([
    prisma.rmaRequest.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.order.findMany({
      where: { customerId: customer.id, status: "delivered" },
      include: { items: { select: { title: true, qty: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <RotateCcw className="w-6 h-6 text-brand-red" /> Returns &amp; Exchanges
      </h1>

      {delivered.length > 0 && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-extrabold text-sm mb-3">Request a Return</h2>
          <ReturnForm orders={delivered.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            items: o.items.map((i) => ({ title: i.title, qty: i.qty })),
          }))} />
        </div>
      )}

      {rmas.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <RotateCcw className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">You don&apos;t have any return requests</p>
          <p className="text-xs text-gray-500 mt-1">Delivered orders can be returned within 14 days.</p>
          <Link href="/account/orders" className="mt-4 inline-block px-5 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">View Orders</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rmas.map((r) => (
            <div key={r.id} className="bg-white border border-brand-border rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm">{r.rmaNumber}</span>
                    <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold capitalize ${STATUS_META[r.status] ?? "bg-gray-100 text-gray-600"}`}>{r.status.replace(/_/g, " ")}</span>
                  </div>
                  <p className="text-sm mt-1.5">{r.qty}× {r.product ?? "Item"} <span className="text-gray-400">· Order {r.orderNumber}</span></p>
                  <p className="text-xs text-gray-600 mt-1">{r.reason}</p>
                  <p className="text-[11px] text-gray-400 mt-1">{r.createdAt.toLocaleDateString("en-PK")} · Preferred: {r.resolution ?? "refund"}</p>
                </div>
                <div className="text-right text-xs">
                  {r.refundId && <p className="font-bold text-emerald-600">Refund issued</p>}
                  {r.adminNotes && <p className="text-gray-500 max-w-[220px]">Note: {r.adminNotes}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
