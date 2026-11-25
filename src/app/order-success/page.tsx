import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import { PurchaseTrack } from "@/components/analytics/TrackEvents";
import { CheckCircle2, Package, Truck, MapPin } from "lucide-react";

export const metadata = { title: "Order Confirmed" };

export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: num } = await searchParams;
  const order = num ? await prisma.order.findUnique({ where: { orderNumber: num }, include: { items: true } }) : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      {order && (
        <PurchaseTrack
          orderId={order.orderNumber}
          value={order.total}
          items={order.items.map((i) => ({ id: i.productId, name: i.title, price: i.price, qty: i.qty, variant: i.variantName }))}
        />
      )}
      <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
      <h1 className="font-display font-extrabold text-3xl">Order Placed Successfully!</h1>
      {order ? (
        <>
          <p className="text-sm text-gray-500 mt-2">Thank you! Your order <strong className="text-brand-graphite">{order.orderNumber}</strong> has been confirmed.</p>
          <div className="mt-8 bg-brand-surface border border-brand-border rounded-3xl p-6 text-left space-y-3">
            <div className="flex items-center gap-3 text-sm"><Package className="w-4 h-4 text-brand-red" /> {order.items.length} item(s) — {order.items.map((i) => `${i.qty}× ${i.title}`).join(", ")}</div>
            <div className="flex items-center gap-3 text-sm"><Truck className="w-4 h-4 text-brand-red" /> {order.courier ?? "National Courier"} • Est. delivery soon</div>
            <div className="flex items-center gap-3 text-sm"><MapPin className="w-4 h-4 text-brand-red" /> {order.city}, {order.address}</div>
            <div className="flex justify-between text-sm font-extrabold pt-3 border-t border-brand-border"><span>Total (COD)</span><span className="text-brand-red">{formatPKR(order.total)}</span></div>
          </div>
          <p className="text-xs text-gray-500 mt-4">Pay cash when your parcel arrives. Track anytime with your order number + phone.</p>
        </>
      ) : (
        <p className="text-sm text-gray-500 mt-2">We couldn&apos;t find that order — contact support with your details.</p>
      )}
      <div className="flex items-center justify-center gap-3 mt-8">
        <Link href={order ? `/track-order?order=${order.orderNumber}` : "/track-order"} className="px-6 py-3 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Track Order</Link>
        <Link href="/shop" className="px-6 py-3 bg-brand-red text-white text-xs font-extrabold rounded-xl">Continue Shopping</Link>
      </div>
    </div>
  );
}
