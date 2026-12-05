import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import Link from "next/link";
import { Download } from "lucide-react";
import RangePicker from "@/components/admin/RangePicker";
import { cookies } from "next/headers";

export const metadata = { title: "Reports" };

const RANGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, all: -1 };

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const cookieRange = (await cookies()).get("admin_range_reports")?.value;
  const requested = sp.range ?? cookieRange;
  const rangeKey = requested && requested in RANGES ? requested : "30d";
  const days = RANGES[rangeKey];
  const since = days >= 0 ? new Date(Date.now() - days * 86400000) : null;
  const where = since ? { createdAt: { gte: since } } : {};

  const [orders, refunds, rmas, expenses, payments, adSpend, poSpend, lowStock] = await Promise.all([
    prisma.order.findMany({ where, select: { total: true, discount: true, shipping: true, status: true } }),
    prisma.refund.findMany({ where: { ...where, status: "processed" }, select: { amount: true } }),
    prisma.rmaRequest.count({ where }),
    prisma.expense.findMany({ where, select: { amount: true, category: true } }),
    prisma.payment.findMany({ where, select: { amount: true, method: true, status: true, fee: true } }),
    prisma.adInsight.aggregate({ _sum: { spend: true }, where: { date: since ? { gte: since } : undefined } }),
    prisma.purchaseOrderItem.aggregate({ _sum: { qty: true }, where: { po: where } }),
    prisma.product.count({ where: { stock: { lte: 5 }, status: "published" } }),
  ]);

  const valid = orders.filter((o) => !["cancelled", "returned", "refunded", "failed_delivery"].includes(o.status));
  const gross = valid.reduce((s, o) => s + o.total, 0);
  const discounts = orders.reduce((s, o) => s + o.discount, 0);
  const shipping = valid.reduce((s, o) => s + o.shipping, 0);
  const refundTotal = refunds.reduce((s, r) => s + r.amount, 0);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const gatewayFees = payments.reduce((s, p) => s + (p.fee ?? 0), 0);
  const netProfit = gross - refundTotal - expenseTotal - gatewayFees - (adSpend._sum.spend ?? 0);

  const byMethod = new Map<string, number>();
  for (const p of payments.filter((x) => x.status === "paid")) byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + p.amount);

  const cards = [
    { title: "Gross sales", value: formatPKR(gross), sub: `${valid.length} orders` },
    { title: "Discounts given", value: formatPKR(discounts), sub: "across all orders" },
    { title: "Shipping charged", value: formatPKR(shipping), sub: "customer-paid" },
    { title: "Refunds processed", value: formatPKR(refundTotal), sub: `${refunds.length} refunds` },
    { title: "RMA requests", value: rmas, sub: "in range" },
    { title: "Operating expenses", value: formatPKR(expenseTotal), sub: `${expenses.length} entries` },
    { title: "Ad spend", value: formatPKR(adSpend._sum.spend ?? 0), sub: "platform-reported" },
    { title: "Net profit", value: formatPKR(netProfit), sub: "gross − refunds − expenses − fees − ads", warn: netProfit < 0 },
    { title: "Low-stock products", value: lowStock, sub: "≤5 units", warn: lowStock > 0 },
    { title: "Units on POs", value: poSpend._sum.qty ?? 0, sub: "ordered from suppliers" },
  ];

  const reports = [
    { name: "Orders / Sales", desc: "Every order with totals, payment + fulfilment status", href: `/api/admin/export/orders?range=${rangeKey}` },
    { name: "Product performance", desc: "Units sold + revenue per product", href: `/api/admin/export/products?range=${rangeKey}` },
    { name: "Category performance", desc: "Units + revenue grouped by category", href: `/api/admin/export/categories?range=${rangeKey}` },
    { name: "Inventory valuation", desc: "Stock levels + cost-based stock value", href: "/api/admin/export/inventory" },
    { name: "Stock movement", desc: "Every inventory change with reason + ref", href: `/api/admin/export/stock-movement?range=${rangeKey}` },
    { name: "Customers (LTV)", desc: "All customers with order count + lifetime value", href: "/api/admin/export/customers" },
    { name: "Discounts", desc: "Coupon usage + limits", href: "/api/admin/export/discounts" },
    { name: "Returns / RMA", desc: "Return requests with status + resolution", href: `/api/admin/export/returns?range=${rangeKey}` },
    { name: "RTO shipments", desc: "Returned-to-origin orders with charges", href: `/api/admin/export/rto?range=${rangeKey}` },
    { name: "Supplier purchases", desc: "POs with ordered/received units + cost", href: `/api/admin/export/supplier-purchases?range=${rangeKey}` },
    { name: "Payment ledger", desc: "Every payment transaction for reconciliation", href: `/api/admin/export/payments?range=${rangeKey}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Reports</h1>
          <p className="text-sm text-gray-500">Business intelligence + CSV exports, all amounts in PKR</p>
        </div>
        <RangePicker
          cookieName="admin_range_reports"
          current={rangeKey}
          options={[["7d", "7D"], ["30d", "30D"], ["90d", "90D"], ["all", "All time"]]}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.title} className={`rounded-2xl border p-4 ${c.warn ? "bg-amber-50 border-amber-200" : "bg-white border-brand-border"}`}>
            <p className={`font-display font-extrabold text-lg ${c.warn ? "text-amber-700" : ""}`}>{c.value}</p>
            <p className="text-[10px] font-bold text-gray-500">{c.title}</p>
            <p className="text-[9px] text-gray-400">{c.sub}</p>
          </div>
        ))}
      </div>

      {byMethod.size > 0 && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold text-sm mb-3">Payment reconciliation — collected by method</h2>
          <div className="flex flex-wrap gap-4">
            {[...byMethod.entries()].map(([m, v]) => (
              <div key={m} className="text-xs"><span className="font-extrabold">{formatPKR(v)}</span> <span className="text-gray-500 uppercase">{m}</span></div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Export reports (CSV)</h2>
        <div className="divide-y divide-brand-border">
          {reports.map((r) => (
            <a key={r.name} href={r.href} className="flex items-center justify-between px-5 py-3.5 hover:bg-brand-surface transition group">
              <div>
                <p className="text-xs font-extrabold">{r.name}</p>
                <p className="text-[10px] text-gray-500">{r.desc}</p>
              </div>
              <Download className="w-4 h-4 text-gray-300 group-hover:text-brand-red" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
