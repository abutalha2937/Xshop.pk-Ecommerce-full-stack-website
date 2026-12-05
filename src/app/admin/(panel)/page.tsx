import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import RangePicker from "@/components/admin/RangePicker";
import { ShoppingCart, Banknote, Package, Users, AlertTriangle, Clock, Truck, RotateCcw, Percent, Download, TrendingUp } from "lucide-react";

export const metadata = { title: "Admin Dashboard" };

const RANGES: Record<string, number> = { today: 0, yesterday: 1, "7d": 7, "30d": 30, "90d": 90 };

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const cookieRange = (await cookies()).get("admin_range_dash")?.value;
  const requested = sp.range ?? cookieRange;
  const rangeKey = requested && requested in RANGES ? requested : "7d";
  const days = RANGES[rangeKey];

  const now = new Date();
  const rangeStart = new Date(now);
  if (days === 0) rangeStart.setHours(0, 0, 0, 0);
  else rangeStart.setTime(now.getTime() - days * 86400000);
  const chartStart = new Date(now.getTime() - 13 * 86400000);

  const rangeOrders = await prisma.order.findMany({
    where: { createdAt: { gte: rangeStart } },
    select: { total: true, status: true, paymentMethod: true, discount: true, items: { select: { qty: true } } },
  });

  const [
    totalOrders, pendingOrders, productCount, customerCount, lowStock,
    recentOrders, dailySales, topItems, refundsAgg, codUncollected,
    // Module-8 overview data
    liveVisitors, todaySessions, returningVisitorGroups, visitorGroups,
    activeCarts, sessionsInCheckout, adSpend, abandonedCarts, recoveredCarts,
    inTransit, outForDelivery, rtoCount, codUnsettled,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ["pending", "confirmed", "processing", "on_hold", "packed", "ready_for_dispatch"] } } }),
    prisma.product.count({ where: { status: "published" } }),
    prisma.customer.count(),
    prisma.product.count({ where: { stock: { lte: 5 }, status: "published" } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { items: { take: 1 } } }),
    prisma.order.findMany({
      where: { createdAt: { gte: chartStart }, status: { notIn: ["cancelled", "returned", "refunded", "failed_delivery"] } },
      select: { total: true, createdAt: true },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "title"],
      _sum: { qty: true, price: true },
      orderBy: { _sum: { qty: "desc" } },
      take: 5,
    }),
    prisma.refund.aggregate({ _sum: { amount: true }, where: { status: "processed", createdAt: { gte: rangeStart } } }),
    prisma.order.aggregate({
      _sum: { codAmount: true },
      where: { paymentMethod: "cod", status: { in: ["shipped", "out_for_delivery", "delivered"] }, codCollectedAt: null },
    }),
    // Visitor overview — "returning" = visitorId with >1 session all-time
    prisma.visitorSession.count({ where: { lastSeen: { gte: new Date(now.getTime() - 5 * 60000) } } }),
    prisma.visitorSession.count({ where: { firstSeen: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } } }),
    prisma.visitorSession.groupBy({ by: ["visitorId"], where: { visitorId: { not: null } }, _count: true, having: { visitorId: { _count: { gt: 1 } } } }),
    prisma.visitorSession.groupBy({ by: ["visitorId"], where: { visitorId: { not: null } }, _count: true }),
    prisma.cart.count({ where: { updatedAt: { gte: new Date(now.getTime() - 30 * 60000) }, items: { some: {} } } }),
    prisma.visitorSession.count({ where: { inCheckout: true, ordered: false, lastSeen: { gte: new Date(now.getTime() - 30 * 60000) } } }),
    // Marketing overview
    prisma.adInsight.aggregate({ _sum: { spend: true }, where: { date: { gte: rangeStart } } }),
    prisma.cart.count({ where: { updatedAt: { lt: new Date(now.getTime() - 30 * 60000) }, items: { some: {} }, recoveryStatus: { not: "recovered" } } }),
    prisma.cart.count({ where: { recoveryStatus: "recovered" } }),
    // Courier overview
    prisma.shipment.count({ where: { status: { in: ["in_transit", "pickup_scheduled"] } } }),
    prisma.shipment.count({ where: { status: "out_for_delivery" } }),
    prisma.shipment.count({ where: { status: "rto" } }),
    prisma.order.aggregate({
      _sum: { codAmount: true },
      where: { paymentMethod: "cod", codCollectedAt: { not: null }, codSettledAt: null },
    }),
  ]);

  // Range aggregates
  const validOrders = rangeOrders.filter((o) => !["cancelled", "returned", "refunded", "failed_delivery"].includes(o.status));
  const revenue = validOrders.reduce((s, o) => s + o.total, 0);
  const codOrders = rangeOrders.filter((o) => o.paymentMethod === "cod");
  const delivered = rangeOrders.filter((o) => o.status === "delivered").length;
  const cancelled = rangeOrders.filter((o) => ["cancelled", "returned", "failed_delivery"].includes(o.status)).length;
  const discounts = rangeOrders.reduce((s, o) => s + o.discount, 0);
  const refunds = refundsAgg._sum.amount ?? 0;
  const aov = validOrders.length ? Math.round(revenue / validOrders.length) : 0;

  const stats = [
    { label: `Orders (${rangeKey === "today" ? "Today" : rangeKey === "yesterday" ? "Yesterday" : `Last ${days}d`})`, value: rangeOrders.length, icon: ShoppingCart, href: "/admin/orders" },
    { label: "Revenue", value: formatPKR(revenue), icon: Banknote, href: "/admin/orders" },
    { label: "Avg Order Value", value: formatPKR(aov), icon: TrendingUp, href: "/admin/orders" },
    { label: "Pending Orders", value: pendingOrders, icon: Clock, href: "/admin/orders/pending" },
    { label: "COD Orders", value: codOrders.length, icon: Truck, href: "/admin/orders" },
    { label: "Delivered", value: delivered, icon: Package, href: "/admin/orders/delivered" },
    { label: "Cancelled/Failed", value: cancelled, icon: RotateCcw, href: "/admin/orders/cancelled" },
    { label: "Discounts Given", value: formatPKR(discounts), icon: Percent, href: "/admin/coupons" },
    { label: "COD Uncollected", value: formatPKR(codUncollected._sum.codAmount ?? 0), icon: Banknote, href: "/admin/orders", warn: (codUncollected._sum.codAmount ?? 0) > 0 },
    { label: "Refunds", value: formatPKR(refunds), icon: RotateCcw, href: "/admin/corporate" },
    { label: "Customers", value: customerCount, icon: Users, href: "/admin/customers" },
    { label: "Low Stock", value: lowStock, icon: AlertTriangle, href: "/admin/inventory", warn: lowStock > 0 },
  ];

  // Module-8 overview rows
  const totalVisitors = visitorGroups.length;
  const retVisitors = returningVisitorGroups.length;
  const spend = adSpend._sum.spend ?? 0;
  type OverviewItem = { label: string; value: string | number; warn?: boolean; live?: boolean };
  const overviewRows: { title: string; href: string; items: OverviewItem[] }[] = [
    {
      title: "Marketing", href: "/admin/ads",
      items: [
        { label: "Ad spend", value: formatPKR(spend) },
        { label: "Store revenue", value: formatPKR(revenue) },
        { label: "ROAS", value: spend > 0 ? `${(revenue / spend).toFixed(2)}x` : "—" },
        { label: "Recovered carts", value: recoveredCarts },
      ],
    },
    {
      title: "Visitors", href: "/admin/visitors",
      items: [
        { label: "Live now", value: liveVisitors, live: liveVisitors > 0 },
        { label: "Today", value: todaySessions },
        { label: "Returning", value: retVisitors },
        { label: "Total visitors", value: totalVisitors },
      ],
    },
    {
      title: "Conversion", href: "/admin/funnel",
      items: [
        { label: "Active carts", value: activeCarts },
        { label: "In checkout", value: sessionsInCheckout },
        { label: "Abandoned", value: abandonedCarts, warn: abandonedCarts > 0 },
        { label: "Order rate", value: todaySessions > 0 ? `${((validOrders.length / todaySessions) * 100).toFixed(1)}%` : "—" },
      ],
    },
    {
      title: "Couriers", href: "/admin/shipping",
      items: [
        { label: "In transit", value: inTransit },
        { label: "Out for delivery", value: outForDelivery },
        { label: "RTO", value: rtoCount, warn: rtoCount > 0 },
        { label: "COD unsettled", value: formatPKR(codUnsettled._sum.codAmount ?? 0), warn: (codUnsettled._sum.codAmount ?? 0) > 0 },
      ],
    },
  ];

  // 14-day sales chart
  const buckets: { label: string; total: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    buckets.push({ label: d.toLocaleDateString("en-PK", { day: "numeric", month: "short" }), total: 0 });
  }
  for (const o of dailySales) {
    const idx = Math.floor((now.getTime() - o.createdAt.getTime()) / 86400000);
    if (idx >= 0 && idx < 14) buckets[13 - idx].total += o.total;
  }
  const maxSale = Math.max(...buckets.map((b) => b.total), 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Dashboard</h1>
          <p className="text-sm text-gray-500">Real-time store performance — {totalOrders} orders all-time</p>
        </div>
        <div className="flex items-center gap-2">
          <RangePicker
            cookieName="admin_range_dash"
            current={rangeKey}
            options={[["today", "Today"], ["yesterday", "Yesterday"], ["7d", "7D"], ["30d", "30D"], ["90d", "90D"]]}
          />
          <Link href={`/api/admin/export/orders?range=${rangeKey}`} className="px-3 py-1.5 bg-brand-graphite text-white text-[11px] font-extrabold rounded-xl flex items-center gap-1 hover:bg-black">
            <Download className="w-3 h-3" /> Export
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`p-4 rounded-2xl border transition hover:shadow-card ${s.warn ? "bg-amber-50 border-amber-200" : "bg-white border-brand-border"}`}>
            <s.icon className={`w-4 h-4 mb-2 ${s.warn ? "text-amber-600" : "text-brand-red"}`} />
            <p className="font-display font-extrabold text-lg">{s.value}</p>
            <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Module-8 overviews: marketing / visitors / conversion / couriers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {overviewRows.map((row) => (
          <Link key={row.title} href={row.href} className="bg-white border border-brand-border rounded-3xl p-5 hover:shadow-card transition">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-3">{row.title} →</p>
            <div className="grid grid-cols-2 gap-3">
              {row.items.map((it) => (
                <div key={it.label}>
                  <p className={`font-display font-extrabold text-base ${it.warn ? "text-amber-600" : it.live ? "text-emerald-600" : ""}`}>
                    {it.live ? `● ${it.value}` : it.value}
                  </p>
                  <p className="text-[9px] font-bold text-gray-500">{it.label}</p>
                </div>
              ))}
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl p-6">
          <h2 className="font-display font-extrabold mb-1">Sales — Last 14 Days</h2>
          <p className="text-xs text-gray-500 mb-5">Delivered &amp; in-transit order value</p>
          <div className="flex items-end gap-1.5 h-40">
            {buckets.map((b, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-brand-red/80 hover:bg-brand-red rounded-t-md transition-all" style={{ height: `${Math.max(4, (b.total / maxSale) * 100)}%` }} title={`${b.label}: ${formatPKR(b.total)}`} />
                <span className="text-[9px] text-gray-400">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-brand-border rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-extrabold">Top Products</h2>
            <Link href="/admin/products" className="text-xs font-bold text-brand-red">All →</Link>
          </div>
          <div className="space-y-3">
            {topItems.length === 0 && <p className="text-sm text-gray-500">No sales yet.</p>}
            {topItems.map((t, i) => (
              <div key={t.productId} className="flex items-center justify-between p-3 rounded-xl bg-brand-surface">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold truncate"><span className="text-brand-red">#{i + 1}</span> {t.title}</p>
                  <p className="text-[11px] text-gray-500">{t._sum.qty ?? 0} units sold</p>
                </div>
                <p className="text-xs font-extrabold shrink-0">{formatPKR(t._sum.price ?? 0)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-extrabold">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-bold text-brand-red">View all →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {recentOrders.length === 0 && <p className="text-sm text-gray-500">No orders yet.</p>}
          {recentOrders.map((o) => (
            <Link key={o.id} href={`/admin/orders/${o.id}`} className="p-3 rounded-xl bg-brand-surface hover:bg-brand-muted transition">
              <p className="text-xs font-extrabold">{o.orderNumber}</p>
              <p className="text-[11px] text-gray-500">{o.guestName ?? "Guest"} • {o.city}</p>
              <div className="flex justify-between mt-1">
                <p className="text-xs font-extrabold">{formatPKR(o.total)}</p>
                <p className="text-[10px] font-bold text-emerald-600 capitalize">{o.status.replace(/_/g, " ")}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
