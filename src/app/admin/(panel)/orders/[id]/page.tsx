import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import { ORDER_STATUSES } from "@/lib/constants";
import OrdersList from "@/components/admin/OrdersList";
import OrderStatusForm from "@/components/admin/OrderStatusForm";
import OrderDetailsForm from "@/components/admin/OrderDetailsForm";
import OrderPaymentPanel from "@/components/admin/OrderPaymentPanel";
import OrderTransactionsPanel from "@/components/admin/OrderTransactionsPanel";
import OrderShipmentsPanel from "@/components/admin/OrderShipmentsPanel";
import RefundToCredit from "@/components/admin/RefundToCredit";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Order Detail" };

export default async function AdminOrderDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("orders.read");
  const { id } = await params;

  // Clean status-filter URLs: /admin/orders/cancelled renders the filtered
  // list. Order IDs are cuids and can never collide with a status word.
  if ((ORDER_STATUSES as readonly string[]).includes(id)) {
    const sp = await searchParams;
    return <OrdersList status={id} q={sp.q?.trim()} page={Math.max(1, Number(sp.page ?? 1) || 1)} basePath={`/admin/orders/${id}`} />;
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      customer: { select: { id: true, name: true, email: true, phone: true } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      shipments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();

  const name = order.guestName ?? order.customer?.name ?? "Guest";
  const phone = order.guestPhone ?? order.customer?.phone ?? "";
  const email = order.guestEmail ?? order.email ?? order.customer?.email ?? "";

  // Duplicate-order warning — same phone + same total within 48h (likely re-order, not fraud)
  const dupCandidates = await prisma.order.findMany({
    where: {
      id: { not: order.id },
      OR: [{ guestPhone: phone }, { customerId: order.customerId ?? undefined }],
      total: order.total,
      createdAt: { gte: new Date(order.createdAt.getTime() - 48 * 3600_000), lte: new Date(order.createdAt.getTime() + 48 * 3600_000) },
    },
    select: { id: true, orderNumber: true, createdAt: true, status: true },
    take: 5,
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/orders" className="text-xs font-bold text-gray-500 hover:text-brand-red">← All orders</Link>
          <h1 className="font-display font-extrabold text-2xl">{order.orderNumber}</h1>
          <p className="text-xs text-gray-500">{order.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/orders/${order.id}/print?type=invoice`} target="_blank" className="px-3 py-1.5 bg-white border border-brand-border text-xs font-extrabold rounded-xl hover:border-brand-red">🧾 Invoice</Link>
          <Link href={`/admin/orders/${order.id}/print?type=packing`} target="_blank" className="px-3 py-1.5 bg-white border border-brand-border text-xs font-extrabold rounded-xl hover:border-brand-red">📦 Packing Slip</Link>
          <span className="px-3 py-1.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl uppercase">{order.status.replace(/_/g, " ")}</span>
        </div>
      </div>

      {dupCandidates.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4">
          <p className="text-xs font-extrabold text-amber-800">⚠ Possible duplicate — {dupCandidates.length} other order(s) for {formatPKR(order.total)} from this phone within ±48h:</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {dupCandidates.map((d) => (
              <Link key={d.id} href={`/admin/orders/${d.id}`} className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-[11px] font-bold text-amber-800 hover:bg-amber-100">
                {d.orderNumber} · {d.status} · {d.createdAt.toLocaleDateString("en-PK")}
              </Link>
            ))}
          </div>
        </div>
      )}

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
            {order.giftCardCode && <p className="text-xs font-bold text-emerald-700">🎁 Gift card {order.giftCardCode} applied (−{formatPKR(order.giftCardAmount ?? 0)})</p>}
            {order.tags && (
              <div className="flex flex-wrap gap-1 pt-1">
                {order.tags.split(",").map((t) => <span key={t} className="px-2 py-0.5 bg-brand-surface border border-brand-border rounded-full text-[9px] font-extrabold">{t.trim()}</span>)}
              </div>
            )}
          </div>

          <RefundToCredit orderId={order.id} />

          <OrderPaymentPanel
            orderId={order.id}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
            codAmount={order.codAmount}
            codCollectedAt={order.codCollectedAt?.toISOString() ?? null}
            codSettledAt={order.codSettledAt?.toISOString() ?? null}
            rtoAt={order.rtoAt?.toISOString() ?? null}
          />
          <OrderTransactionsPanel
            orderId={order.id}
            orderTotal={order.total}
            payments={order.payments.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))}
            refunds={order.refunds.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
          />
          {order.rtoAt && (
            <div className="bg-red-50 border border-red-200 rounded-3xl p-5 space-y-1">
              <h2 className="font-display font-extrabold text-red-700">Return to Origin</h2>
              <p className="text-xs text-red-600">Received: {order.rtoAt.toLocaleDateString("en-PK")}</p>
              {order.rtoCharges != null && <p className="text-xs text-red-600">Courier charges: {formatPKR(order.rtoCharges)}</p>}
              {order.rtoReason && <p className="text-xs text-red-600">Reason: {order.rtoReason}</p>}
            </div>
          )}

          <OrderShipmentsPanel
            orderId={order.id}
            shipments={order.shipments.map((s) => ({
              id: s.id, courier: s.courier, trackingNumber: s.trackingNumber, status: s.status,
              codAmount: s.codAmount, deliveredAt: s.deliveredAt?.toISOString() ?? null, createdAt: s.createdAt.toISOString(),
            }))}
          />
          <OrderDetailsForm
            orderId={order.id} courier={order.courier} trackingNumber={order.trackingNumber} adminNotes={order.adminNotes}
            tags={order.tags} guestName={order.guestName} guestPhone={order.guestPhone} guestEmail={order.guestEmail}
            city={order.city} address={order.address} area={order.area}
          />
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
