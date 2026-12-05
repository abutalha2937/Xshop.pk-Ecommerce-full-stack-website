import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { getSettings } from "@/lib/settings";
import { formatPKR } from "@/lib/utils";
import Link from "next/link";
import { CourierSettingsForm, ShipmentRefreshButton, CodSettleButton, ShipmentStatusSelect } from "@/components/admin/ShippingBoard";

export const metadata = { title: "Shipping & Couriers" };

export default async function AdminShippingPage() {
  await requireAdmin("shipments");
  const settings = await getSettings();

  const couriers = [
    { key: "tcs", name: "TCS" },
    { key: "leopards", name: "Leopards Courier" },
    { key: "mnp", name: "M&P Courier" },
    { key: "trax", name: "Trax" },
    { key: "postex", name: "PostEx" },
  ];

  const [shipments, codOrders, rtoOrders] = await Promise.all([
    prisma.shipment.findMany({
      include: { order: { select: { orderNumber: true, guestName: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    }),
    prisma.order.findMany({
      where: { paymentMethod: "cod", codAmount: { gt: 0 }, status: { in: ["shipped", "out_for_delivery", "delivered", "returned"] } },
      select: { id: true, orderNumber: true, codAmount: true, codCollectedAt: true, codSettledAt: true, codSettlementRef: true, courier: true, trackingNumber: true, status: true },
      orderBy: { createdAt: "desc" }, take: 100,
    }),
    prisma.order.findMany({
      where: { status: "returned" },
      select: { id: true, orderNumber: true, courier: true, trackingNumber: true, rtoAt: true, rtoCharges: true, rtoReason: true, total: true },
      orderBy: { rtoAt: "desc" }, take: 50,
    }),
  ]);

  // COD reconciliation numbers
  const codBooked = codOrders.reduce((s, o) => s + (o.codAmount ?? 0), 0);
  const codCollected = codOrders.filter((o) => o.codCollectedAt).reduce((s, o) => s + (o.codAmount ?? 0), 0);
  const codSettled = codOrders.filter((o) => o.codSettledAt).reduce((s, o) => s + (o.codAmount ?? 0), 0);
  const codOutstanding = codCollected - codSettled;
  const rtoCharges = rtoOrders.reduce((s, o) => s + (o.rtoCharges ?? 0), 0);
  const deliveredTotal = await prisma.shipment.count({ where: { status: "delivered" } });
  const rtoTotal = await prisma.shipment.count({ where: { status: "rto" } });
  const rtoRate = deliveredTotal + rtoTotal > 0 ? ((rtoTotal / (deliveredTotal + rtoTotal)) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Shipping &amp; Couriers</h1>
        <p className="text-sm text-gray-500">Courier connections, shipment board, COD reconciliation, RTO management</p>
      </div>

      {/* Courier status cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {couriers.map((c) => {
          const enabled = settings[`courier_${c.key}_enabled`] === "true";
          const hasKey = !!settings[`courier_${c.key}_api_key`];
          const hasAccount = !!settings[`courier_${c.key}_account_no`];
          const lastErr = settings[`courier_${c.key}_last_error`];
          return (
            <div key={c.key} className="bg-white border border-brand-border rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-display font-extrabold text-sm">{c.name}</p>
                <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${enabled && hasKey ? "bg-emerald-50 text-emerald-700" : enabled ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-500"}`}>
                  {enabled ? (hasKey ? "Configured" : "Missing API key") : "Disabled"}
                </span>
              </div>
              <div className="text-[10px] text-gray-500 space-y-0.5">
                <p>API key: {hasKey ? "saved (encrypted)" : "not set"} · Account: {hasAccount ? settings[`courier_${c.key}_account_no`] : "not set"}</p>
                {lastErr && <p className="text-red-500">Last error: {lastErr}</p>}
                <p className="text-gray-400">Live API booking: pending courier credentials — manual booking available on order pages</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Courier settings form */}
      <details className="bg-white border border-brand-border rounded-3xl p-5 group">
        <summary className="font-display font-extrabold text-sm cursor-pointer">Courier connection settings</summary>
        <p className="text-[10px] text-gray-400 mt-1 mb-4">Credentials are encrypted at rest and never sent to the browser. Leave secret fields blank to keep existing values.</p>
        <CourierSettingsForm settings={settings} couriers={couriers} />
      </details>

      {/* Shipments board */}
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Shipments ({shipments.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                <th className="p-3">Order</th><th className="p-3">Courier</th><th className="p-3">Tracking #</th>
                <th className="p-3">Status</th><th className="p-3">COD</th><th className="p-3">Last sync</th><th className="p-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td className="p-3">
                    <Link href={`/admin/orders/${s.orderId}`} className="font-extrabold text-brand-red hover:underline">{s.order.orderNumber}</Link>
                    <p className="text-[10px] text-gray-500">{s.order.guestName ?? ""}</p>
                  </td>
                  <td className="p-3 font-bold capitalize">{s.courier}</td>
                  <td className="p-3 font-mono text-[11px]">{s.trackingNumber ?? "—"}</td>
                  <td className="p-3"><ShipmentStatusSelect shipmentId={s.id} status={s.status} /></td>
                  <td className="p-3">{s.codAmount != null ? formatPKR(s.codAmount) : "—"}</td>
                  <td className="p-3 text-[10px] text-gray-500">
                    {s.lastSyncAt ? s.lastSyncAt.toLocaleString("en-PK") : "never"}
                    {s.lastSyncStatus && <p className="text-gray-400">{s.lastSyncStatus}</p>}
                  </td>
                  <td className="p-3"><ShipmentRefreshButton shipmentId={s.id} /></td>
                </tr>
              ))}
              {shipments.length === 0 && <tr><td colSpan={7} className="p-5 text-gray-400">No shipments yet — book one from an order page</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* COD reconciliation */}
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-brand-border">
          <h2 className="font-display font-extrabold text-sm">COD reconciliation</h2>
          <div className="flex gap-4 text-[11px]">
            <span>Booked: <b>{formatPKR(codBooked)}</b></span>
            <span>Collected by courier: <b>{formatPKR(codCollected)}</b></span>
            <span>Settled to store: <b className="text-emerald-700">{formatPKR(codSettled)}</b></span>
            <span>Outstanding: <b className={codOutstanding > 0 ? "text-red-600" : "text-emerald-700"}>{formatPKR(codOutstanding)}</b></span>
          </div>
        </div>
        <p className="px-5 pt-3 text-[10px] text-gray-400">Delivery does not mean the money reached the store — remittance is tracked separately per courier settlement.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                <th className="p-3">Order</th><th className="p-3">Courier</th><th className="p-3">COD amount</th>
                <th className="p-3">Collected</th><th className="p-3">Settled</th><th className="p-3">Ref</th><th className="p-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {codOrders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-extrabold text-brand-red hover:underline">{o.orderNumber}</Link></td>
                  <td className="p-3 capitalize">{o.courier ?? "—"}</td>
                  <td className="p-3 font-bold">{formatPKR(o.codAmount ?? 0)}</td>
                  <td className="p-3">{o.codCollectedAt ? o.codCollectedAt.toLocaleDateString("en-PK") : "—"}</td>
                  <td className="p-3">{o.codSettledAt ? o.codSettledAt.toLocaleDateString("en-PK") : <span className="text-amber-600 font-bold">pending</span>}</td>
                  <td className="p-3 font-mono text-[10px]">{o.codSettlementRef ?? "—"}</td>
                  <td className="p-3">{o.codCollectedAt && !o.codSettledAt && <CodSettleButton orderId={o.id} />}</td>
                </tr>
              ))}
              {codOrders.length === 0 && <tr><td colSpan={7} className="p-5 text-gray-400">No COD shipments yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* RTO board */}
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-brand-border">
          <h2 className="font-display font-extrabold text-sm">Return-to-origin ({rtoOrders.length})</h2>
          <div className="flex gap-4 text-[11px]">
            <span>RTO rate: <b>{rtoRate}%</b></span>
            <span>Return charges: <b className="text-red-600">{formatPKR(rtoCharges)}</b></span>
          </div>
        </div>
        <div className="divide-y divide-brand-border">
          {rtoOrders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
              <div>
                <Link href={`/admin/orders/${o.id}`} className="font-extrabold text-brand-red hover:underline">{o.orderNumber}</Link>
                <span className="text-gray-500"> — {o.courier ?? "manual"}{o.trackingNumber ? ` · ${o.trackingNumber}` : ""}</span>
                {o.rtoReason && <p className="text-[10px] text-gray-500 mt-0.5">Reason: {o.rtoReason}</p>}
              </div>
              <div className="text-right text-[10px] text-gray-500">
                <p>{o.rtoAt ? `Returned ${o.rtoAt.toLocaleDateString("en-PK")}` : ""}</p>
                {o.rtoCharges != null && <p className="text-red-600 font-bold">Charge: {formatPKR(o.rtoCharges)}</p>}
              </div>
            </div>
          ))}
          {rtoOrders.length === 0 && <p className="p-5 text-sm text-gray-400">No returned shipments</p>}
        </div>
      </div>
    </div>
  );
}
