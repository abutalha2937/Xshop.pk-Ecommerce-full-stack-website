import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { formatPKR } from "@/lib/utils";
import { Package, MapPin, CreditCard, Truck, FileText, ChevronLeft, CircleCheck, Circle } from "lucide-react";
import { StatusPill } from "@/app/(site)/account/page";
import OrderActions from "@/components/account/OrderActions";

export const metadata = { title: "Order Details" };

const TIMELINE_STEPS = ["pending", "confirmed", "processing", "packed", "ready_for_dispatch", "out_for_delivery", "delivered"];

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) return null;
  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: { id, customerId: customer.id },
    include: {
      items: { include: { product: { select: { slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } } },
      payments: { orderBy: { createdAt: "desc" } },
      shipments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const reached = new Set(order.statusHistory.map((h) => h.status));
  const stepIndex = TIMELINE_STEPS.findLastIndex((s) => reached.has(s));
  const cancelled = ["cancelled", "returned", "refunded", "failed_delivery"].includes(order.status);
  const canCancel = ["pending", "confirmed", "processing", "on_hold", "packed", "ready_for_dispatch"].includes(order.status);
  const shipment = order.shipments[0];

  return (
    <div className="space-y-5">
      <Link href="/account/orders" className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-brand-red"><ChevronLeft className="w-4 h-4" /> Back to orders</Link>

      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-extrabold text-xl">{order.orderNumber}</h1>
              <StatusPill status={order.status} />
            </div>
            <p className="text-xs text-gray-500 mt-1">Placed {order.createdAt.toLocaleString("en-PK")}</p>
          </div>
          <Link href={`/account/orders/${order.id}/invoice`} target="_blank" className="px-4 py-2.5 bg-brand-surface border border-brand-border hover:border-brand-red text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 transition">
            <FileText className="w-3.5 h-3.5" /> Invoice
          </Link>
        </div>

        {/* Timeline */}
        {!cancelled && (
          <div className="mt-6 flex items-center">
            {TIMELINE_STEPS.map((s, i) => {
              const done = i <= stepIndex;
              const current = i === stepIndex;
              return (
                <div key={s} className="flex-1 flex flex-col items-center relative">
                  {i > 0 && <div className={`absolute left-0 right-1/2 top-3 h-0.5 -translate-y-1/2 ${i <= stepIndex ? "bg-brand-red" : "bg-brand-border"}`} />}
                  {i < TIMELINE_STEPS.length - 1 && <div className={`absolute left-1/2 right-0 top-3 h-0.5 -translate-y-1/2 ${i < stepIndex ? "bg-brand-red" : "bg-brand-border"}`} />}
                  {done ? <CircleCheck className={`w-6 h-6 relative z-10 ${current ? "text-brand-red" : "text-emerald-500"}`} /> : <Circle className="w-6 h-6 relative z-10 text-gray-300" />}
                  <p className={`text-[9px] font-bold mt-1.5 capitalize text-center ${done ? "text-brand-graphite" : "text-gray-400"}`}>{s.replace(/_/g, " ")}</p>
                </div>
              );
            })}
          </div>
        )}
        {cancelled && (
          <div className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 capitalize">
            Order {order.status.replace(/_/g, " ")}
          </div>
        )}

        {/* Status history */}
        {order.statusHistory.length > 0 && (
          <div className="mt-5 pt-4 border-t border-brand-border">
            <p className="text-[10px] font-extrabold uppercase text-gray-400 mb-2">History</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {[...order.statusHistory].reverse().map((h) => (
                <div key={h.id} className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="capitalize font-bold">{h.status.replace(/_/g, " ")}{h.note ? <span className="font-normal text-gray-500"> — {h.note}</span> : null}</span>
                  <span className="text-gray-400 text-[10px] shrink-0">{h.createdAt.toLocaleString("en-PK")}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Items */}
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold mb-4 flex items-center gap-2"><Package className="w-4 h-4 text-brand-red" /> Items ({order.items.length})</h2>
          <div className="space-y-3">
            {order.items.map((i) => {
              const img = i.image ?? i.product.images[0]?.url;
              return (
                <div key={i.id} className="flex items-center gap-4 p-3 rounded-2xl bg-brand-surface/50">
                  <Link href={i.product.slug ? `/product/${i.product.slug}` : "#"} className="w-14 h-14 rounded-xl bg-white border border-brand-border overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img && <img src={img} alt={i.title} className="w-full h-full object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={i.product.slug ? `/product/${i.product.slug}` : "#"} className="text-sm font-bold line-clamp-1 hover:text-brand-red">{i.title}</Link>
                    <p className="text-[11px] text-gray-500">{i.variantName ?? ""} {i.sku ? `· SKU ${i.sku}` : ""}</p>
                    <p className="text-xs font-bold mt-0.5">{i.qty} × {formatPKR(i.price)}</p>
                  </div>
                  <p className="font-extrabold text-sm shrink-0">{formatPKR(i.qty * i.price)}</p>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div className="mt-5 pt-4 border-t border-brand-border space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-bold">{formatPKR(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between"><span className="text-gray-500">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span><span className="font-bold text-emerald-600">−{formatPKR(order.discount)}</span></div>}
            {(order.giftCardAmount ?? 0) > 0 && <div className="flex justify-between"><span className="text-gray-500">Gift card</span><span className="font-bold text-emerald-600">−{formatPKR(order.giftCardAmount!)}</span></div>}
            {order.creditUsed > 0 && <div className="flex justify-between"><span className="text-gray-500">Store credit</span><span className="font-bold text-emerald-600">−{formatPKR(order.creditUsed)}</span></div>}
            <div className="flex justify-between"><span className="text-gray-500">Shipping</span><span className="font-bold">{order.shipping === 0 ? "FREE" : formatPKR(order.shipping)}</span></div>
            <div className="flex justify-between pt-2 border-t border-brand-border text-base"><span className="font-extrabold">Total</span><span className="font-extrabold text-brand-red">{formatPKR(order.total)}</span></div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white border border-brand-border rounded-3xl p-5">
            <h3 className="font-extrabold text-sm flex items-center gap-2 mb-3"><CreditCard className="w-4 h-4 text-brand-red" /> Payment</h3>
            <p className="text-sm font-bold capitalize">{order.paymentMethod.replace(/_/g, " ")}</p>
            <p className={`text-xs font-bold mt-1 capitalize ${order.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"}`}>{order.paymentStatus.replace(/_/g, " ")}</p>
            {order.payments[0]?.reference && <p className="text-[10px] text-gray-400 mt-1">Ref: {order.payments[0].reference}</p>}
          </div>

          <div className="bg-white border border-brand-border rounded-3xl p-5">
            <h3 className="font-extrabold text-sm flex items-center gap-2 mb-3"><MapPin className="w-4 h-4 text-brand-red" /> Delivery Address</h3>
            <p className="text-sm font-bold">{order.guestName ?? customer.name}</p>
            <p className="text-xs text-gray-600 mt-1">{order.address}{order.area ? `, ${order.area}` : ""}</p>
            <p className="text-xs text-gray-600">{order.city}{order.landmark ? ` — near ${order.landmark}` : ""}</p>
            <p className="text-xs text-gray-500 mt-1">{order.guestPhone ?? customer.phone}</p>
          </div>

          {shipment && (
            <div className="bg-white border border-brand-border rounded-3xl p-5">
              <h3 className="font-extrabold text-sm flex items-center gap-2 mb-3"><Truck className="w-4 h-4 text-brand-red" /> Shipment</h3>
              <p className="text-sm font-bold uppercase">{shipment.courier}</p>
              {shipment.trackingNumber && <p className="text-xs text-gray-600 mt-1 font-mono">{shipment.trackingNumber}</p>}
              <p className="text-xs font-bold mt-1 capitalize">{shipment.status.replace(/_/g, " ")}</p>
            </div>
          )}

          <OrderActions
            orderId={order.id}
            orderNumber={order.orderNumber}
            orderStatus={order.status}
            canCancel={canCancel}
            trackUrl={`/track-order?order=${order.orderNumber}&phone=${encodeURIComponent(order.guestPhone ?? customer.phone)}`}
          />
        </div>
      </div>
    </div>
  );
}
