import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { getSettings } from "@/lib/settings";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import PrintButton from "@/components/admin/PrintButton";

export const metadata = { title: "Print" };

export default async function OrderPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { type = "invoice" } = await searchParams;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, customer: true },
  });
  if (!order) notFound();

  const settings = await getSettings();
  const isInvoice = type === "invoice";
  const name = order.guestName ?? order.customer?.name ?? "Guest";
  const phone = order.guestPhone ?? order.customer?.phone ?? "";
  const email = order.guestEmail ?? order.email ?? order.customer?.email ?? "";

  return (
    <div className="min-h-screen bg-white text-black p-8 print:p-0" style={{ fontFamily: "ui-sans-serif, system-ui" }}>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start justify-between print:hidden">
          <p className="text-sm text-gray-500">{isInvoice ? "Invoice" : "Packing Slip"} — use your browser's print dialog</p>
          <PrintButton />
        </div>

        <div className="flex items-start justify-between border-b-2 border-black pb-4">
          <div>
            {settings.storeLogo?.trim() ? (
              <img src={settings.storeLogo} alt={settings.storeName ?? "Store logo"} className="h-14 w-auto max-w-[240px] object-contain" />
            ) : (
              <h1 className="text-2xl font-extrabold tracking-tight">XSHOP<span className="text-red-600">.PK</span></h1>
            )}
            <p className="text-xs text-gray-600">{isInvoice ? "TAX INVOICE / ORDER RECEIPT" : "PACKING SLIP"}</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-extrabold">{order.orderNumber}</p>
            <p className="text-gray-600">{order.createdAt.toLocaleDateString("en-PK", { dateStyle: "medium" })}</p>
            <p className="text-xs uppercase font-bold mt-1">{order.status.replace(/_/g, " ")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 mb-1">Ship To</p>
            <p className="font-bold">{name}</p>
            <p>{formatPkPhone(phone)}</p>
            {email && <p>{email}</p>}
            <p>{order.address}{order.area ? `, ${order.area}` : ""}</p>
            <p>{order.city}{order.landmark ? ` — ${order.landmark}` : ""}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500 mb-1">Payment</p>
            <p className="font-bold uppercase">{order.paymentMethod.replace(/_/g, " ")}</p>
            {isInvoice && <p className="capitalize">{order.paymentStatus.replace(/_/g, " ")}</p>}
            {order.courier && <p className="mt-1">Courier: {order.courier}</p>}
            {order.trackingNumber && <p>Tracking: {order.trackingNumber}</p>}
          </div>
        </div>

        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className="py-2">Item</th>
              <th className="py-2">Variant</th>
              <th className="py-2 text-center">Qty</th>
              {isInvoice && <th className="py-2 text-right">Unit</th>}
              {isInvoice && <th className="py-2 text-right">Amount</th>}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-gray-200">
                <td className="py-2 font-bold">{item.title}{item.sku ? <span className="text-gray-500 font-normal text-xs"> ({item.sku})</span> : null}</td>
                <td className="py-2">{item.variantName ?? "—"}</td>
                <td className="py-2 text-center">{item.qty}</td>
                {isInvoice && <td className="py-2 text-right">{formatPKR(item.price)}</td>}
                {isInvoice && <td className="py-2 text-right font-bold">{formatPKR(item.price * item.qty)}</td>}
              </tr>
            ))}
          </tbody>
        </table>

        {isInvoice && (
          <div className="ml-auto w-64 space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPKR(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between"><span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span><span>−{formatPKR(order.discount)}</span></div>}
            <div className="flex justify-between"><span>Shipping</span><span>{order.shipping === 0 ? "FREE" : formatPKR(order.shipping)}</span></div>
            <div className="flex justify-between border-t-2 border-black pt-2 font-extrabold text-base"><span>Total</span><span>{formatPKR(order.total)}</span></div>
            {order.paymentMethod === "cod" && order.codAmount != null && (
              <div className="flex justify-between font-bold text-red-600"><span>COD to collect</span><span>{formatPKR(order.codAmount)}</span></div>
            )}
          </div>
        )}

        {order.notes && (
          <div className="text-xs text-gray-600 border border-gray-200 rounded p-3">
            <span className="font-bold">Customer note: </span>{order.notes}
          </div>
        )}

        <p className="text-center text-xs text-gray-400 pt-6 border-t border-gray-200">
          Thank you for shopping at XSHOP.PK — WhatsApp support available on our website.
        </p>
      </div>
    </div>
  );
}
