import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import OrderStatusForm from "@/components/admin/OrderStatusForm";
import OrderDetailsForm from "@/components/admin/OrderDetailsForm";

export const metadata = { title: "Order Detail" };

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      customer: { select: { id: true, name: true, email: true, phone: true } },
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const name = order.guestName ?? order.customer?.name ?? "Guest";
  const phone = order.guestPhone ?? order.customer?.phone ?? "";
  const email = order.guestEmail ?? order.email ?? order.customer?.email ?? "";

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-xs font-bold text-gray-500 hover:text-brand-red">← All orders</Link>
          <h1 className="font-display font-extrabold text-2xl">{order.orderNumber}</h1>
          <p className="text-xs text-gray-500">{order.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>
        </div>
        <span className="px-3 py-1.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl uppercase">{order.status.replace(/_/g, " ")}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Items ({order.items.length})</h2>
          <div className="divide-y divide-brand-border">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image ?? ""} alt="" className="w-14 h-14 rounded-xl object-cover border border-brand-border bg-brand-surface" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-extrabold truncate">{item.title}</p>
                  <p className="text-[11px] text-gray-500">{item.variantName ?? "Default"} × {item.qty}</p>
                </div>
                <p className="text-sm font-extrabold">{formatPKR(item.price * item.qty)}</p>
              </div>
            ))}
          </div>
          <div className="p-5 border-t border-brand-border space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span className="font-bold">{formatPKR(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between"><span className="text-gray-500">Discount {order.couponCode ? `(${order.couponCode})` : ""}</span><span className="font-bold text-emerald-600">−{formatPKR(order.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-gray-500">Shipping</span><span className="font-bold">{order.shipping === 0 ? "FREE" : formatPKR(order.shipping)}</span></div>
            <div className="flex justify-between pt-2 border-t border-brand-border text-base"><span className="font-extrabold">Total</span><span className="font-extrabold text-brand-red">{formatPKR(order.total)}</span></div>
            {order.codAmount != null && <div className="flex justify-between pt-1"><span className="text-gray-500">COD to collect</span><span className="font-extrabold">{formatPKR(order.codAmount)}</span></div>}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
            <h2 className="font-display font-extrabold">Customer</h2>
            <p className="text-sm font-extrabold">{name}</p>
            <p className="text-xs text-gray-600">📞 {formatPkPhone(phone)}</p>
            {email && <p className="text-xs text-gray-600 break-all">✉️ {email}</p>}
            <p className="text-xs text-gray-600">📍 {order.address}{order.area ? `, ${order.area}` : ""}, {order.city}{order.landmark ? ` (${order.landmark})` : ""}</p>
            {order.notes && <p className="text-xs text-gray-500 italic bg-brand-surface rounded-lg p-2">&ldquo;{order.notes}&rdquo;</p>}
          </div>

          <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
            <h2 className="font-display font-extrabold">Payment</h2>
            <p className="text-sm font-bold uppercase">{order.paymentMethod}</p>
            <p className="text-xs text-gray-500">Status: <span className="font-bold capitalize">{order.paymentStatus}</span></p>
          </div>

          <OrderDetailsForm orderId={order.id} courier={order.courier} trackingNumber={order.trackingNumber} adminNotes={order.adminNotes} />
          <OrderStatusForm orderId={order.id} current={order.status} />

          <div className="bg-white border border-brand-border rounded-3xl p-5">
            <h2 className="font-display font-extrabold mb-3">Status History</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {order.statusHistory.map((h) => (
                <div key={h.id} className="text-xs">
                  <p className="font-extrabold capitalize">{h.status.replace(/_/g, " ")}</p>
                  <p className="text-gray-500">{h.note} • {h.createdAt.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
