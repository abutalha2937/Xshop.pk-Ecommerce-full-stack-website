import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import { ShoppingCart, Banknote, Package, Users, AlertTriangle, Clock } from "lucide-react";

export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboard() {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400000);

  const [orders, revenueAgg, pendingOrders, productCount, customerCount, lowStock, recentOrders, dailySales] = await Promise.all([
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: { notIn: ["cancelled", "returned"] } } }),
    prisma.order.count({ where: { status: { in: ["pending", "confirmed", "processing"] } } }),
    prisma.product.count({ where: { status: "published" } }),
    prisma.customer.count(),
    prisma.product.count({ where: { stock: { lte: 5 }, status: "published" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { items: { take: 1 } },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: fourteenDaysAgo }, status: { notIn: ["cancelled", "returned"] } },
      select: { total: true, createdAt: true },
    }),
  ]);

  // bucket sales per day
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

  const stats = [
    { label: "Total Orders", value: orders, icon: ShoppingCart, href: "/admin/orders" },
    { label: "Total Revenue", value: formatPKR(revenueAgg._sum.total ?? 0), icon: Banknote, href: "/admin/orders" },
    { label: "Pending Orders", value: pendingOrders, icon: Clock, href: "/admin/orders?status=pending" },
    { label: "Published Products", value: productCount, icon: Package, href: "/admin/products" },
    { label: "Customers", value: customerCount, icon: Users, href: "/admin/customers" },
    { label: "Low Stock Items", value: lowStock, icon: AlertTriangle, href: "/admin/inventory", warn: lowStock > 0 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Dashboard</h1>
        <p className="text-sm text-gray-500">Real-time store performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`p-5 rounded-2xl border transition hover:shadow-card ${s.warn ? "bg-amber-50 border-amber-200" : "bg-white border-brand-border"}`}>
            <s.icon className={`w-5 h-5 mb-2 ${s.warn ? "text-amber-600" : "text-brand-red"}`} />
            <p className="font-display font-extrabold text-xl">{s.value}</p>
            <p className="text-[11px] text-gray-500 font-semibold mt-0.5">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl p-6">
          <h2 className="font-display font-extrabold mb-1">Sales — Last 14 Days</h2>
          <p className="text-xs text-gray-500 mb-5">Delivered &amp; in-transit order value</p>
          <div className="flex items-end gap-1.5 h-40">
            {buckets.map((b, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                <div
                  className="w-full bg-brand-red/80 hover:bg-brand-red rounded-t-md transition-all"
                  style={{ height: `${Math.max(4, (b.total / maxSale) * 100)}%` }}
                  title={`${b.label}: ${formatPKR(b.total)}`}
                />
                <span className="text-[9px] text-gray-400">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-brand-border rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-extrabold">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-bold text-brand-red">View all →</Link>
          </div>
          <div className="space-y-3">
            {recentOrders.length === 0 && <p className="text-sm text-gray-500">No orders yet.</p>}
            {recentOrders.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between p-3 rounded-xl bg-brand-surface hover:bg-brand-muted transition">
                <div>
                  <p className="text-xs font-extrabold">{o.orderNumber}</p>
                  <p className="text-[11px] text-gray-500">{o.guestName ?? "Guest"} • {o.city}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-extrabold">{formatPKR(o.total)}</p>
                  <p className="text-[10px] font-bold text-emerald-600 capitalize">{o.status.replace(/_/g, " ")}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
