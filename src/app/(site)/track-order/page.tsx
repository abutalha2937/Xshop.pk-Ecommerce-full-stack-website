import { prisma } from "@/lib/db";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import TrackOrderForm from "@/components/track/TrackOrderForm";
import { Package, CheckCircle2 } from "lucide-react";

export const metadata = { title: "Track Your Order" };

const STATUS_STEPS = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"];
const STATUS_LABELS: Record<string, string> = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ order?: string; phone?: string }> }) {
  const sp = await searchParams;
  let order = null;
  if (sp.order && sp.phone) {
    const phone = formatPkPhone(sp.phone);
    order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: sp.order.toUpperCase() },
        OR: [{ guestPhone: phone }, { customer: { phone } }],
      },
      include: { items: true, customer: { select: { name: true } }, statusHistory: { orderBy: { createdAt: "asc" } } },
    });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-xl mx-auto mb-8">
        <span className="px-3 py-1 rounded-full bg-brand-red/10 text-brand-red text-xs font-extrabold uppercase">Live Parcel Tracking</span>
        <h1 className="font-display font-extrabold text-2xl sm:text-4xl mt-2">Track Your XSHOP.PK Order</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">Enter your order number and the phone number used at checkout.</p>
      </div>

      <TrackOrderForm initialOrder={sp.order ?? ""} initialPhone={sp.phone ?? ""} />

      {sp.order && !order && (
        <div className="mt-6 p-6 rounded-2xl bg-red-50 text-center text-sm text-brand-red font-bold border border-red-200">
          No order found for that order number + phone combination.
        </div>
      )}

      {order && (
        <div className="mt-8 bg-white border border-brand-border rounded-3xl p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-brand-border">
            <div>
              <span className="text-xs font-bold text-gray-500">
                Order ID: <strong className="text-brand-graphite">{order.orderNumber}</strong>
                {order.trackingNumber && <> • AWB: <strong className="text-brand-red">{order.trackingNumber}</strong></>}
              </span>
              <h2 className="font-display font-extrabold text-xl mt-0.5">{order.guestName ?? order.customer?.name ?? "Customer"} — {order.city}</h2>
              <p className="text-xs text-gray-500">{order.address}</p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-extrabold">
                {STATUS_LABELS[order.status] ?? order.status}
              </span>
              <p className="text-xs font-bold mt-1">{order.courier ?? "Courier TBD"} • {formatPKR(order.total)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STATUS_STEPS.map((step, idx) => {
              const currentIdx = STATUS_STEPS.indexOf(order.status);
              const done = order.status === "delivered" ? true : idx <= (currentIdx === -1 ? 0 : currentIdx);
              const isCurrent = order.status === step;
              return (
                <div key={step} className={`p-4 rounded-2xl border ${done ? "bg-brand-surface border-brand-graphite" : "bg-white border-brand-border opacity-60"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center ${done ? "bg-brand-red text-white" : "bg-gray-200 text-gray-600"}`}>
                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                    </span>
                    {isCurrent && <span className="text-[10px] font-bold text-brand-red uppercase">Now</span>}
                  </div>
                  <p className="text-xs font-extrabold">{STATUS_LABELS[step]}</p>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> Items</h3>
            <div className="space-y-2">
              {order.items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">{i.qty}× {i.title}{i.variantName ? ` (${i.variantName})` : ""}</span>
                  <span className="font-bold">{formatPKR(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
