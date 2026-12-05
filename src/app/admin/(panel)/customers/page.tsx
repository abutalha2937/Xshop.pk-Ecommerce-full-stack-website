import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Customers" };

const SEGMENTS = ["all", "new", "returning", "vip", "inactive", "blocked"] as const;

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; segment?: string }> }) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const segment = SEGMENTS.includes(sp.segment as (typeof SEGMENTS)[number]) ? sp.segment! : "all";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const PAGE_SIZE = 25;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000);

  const baseWhere = q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {};
  const where = {
    ...baseWhere,
    ...(segment === "new" ? { createdAt: { gte: thirtyDaysAgo } } : {}),
    ...(segment === "returning" ? { orders: { some: {} }, createdAt: { lt: thirtyDaysAgo } } : {}),
    ...(segment === "inactive" ? { orders: { none: { createdAt: { gte: ninetyDaysAgo } } } } : {}),
    ...(segment === "blocked" ? { blocked: true } : {}),
  };

  const [customers, total, stats, vipIds] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: {
        _count: { select: { orders: true } },
        orders: { select: { total: true, status: true, city: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
    prisma.customer.aggregate({ _count: true }),
    // VIP = top spenders — fetch customers with order totals, compute in JS (SQLite-safe)
    prisma.customer.findMany({
      select: { id: true, orders: { select: { total: true, status: true } } },
      take: 500,
    }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  const spentBy = new Map(vipIds.map((c) => [
    c.id,
    c.orders.filter((o) => !["cancelled", "returned", "refunded", "failed_delivery"].includes(o.status)).reduce((s, o) => s + o.total, 0),
  ]));
  const vipThreshold = 50000;
  const vipSet = new Set([...spentBy.entries()].filter(([, v]) => v >= vipThreshold).map(([k]) => k));
  const rows = segment === "vip" ? customers.filter((c) => vipSet.has(c.id)) : customers;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Customers</h1>
        <p className="text-sm text-gray-500">{stats._count} registered accounts</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SEGMENTS.map((s) => (
          <Link
            key={s}
            href={`/admin/customers?segment=${s}${q ? `&q=${q}` : ""}`}
            className={`px-3 py-1.5 text-[11px] font-extrabold rounded-xl capitalize transition ${s === segment ? "bg-brand-red text-white" : "bg-white border border-brand-border hover:border-brand-red"}`}
          >
            {s === "vip" ? `VIP (≥${formatPKR(vipThreshold)})` : s}
          </Link>
        ))}
        <a href="/api/admin/export/customers" className="px-3 py-1.5 bg-brand-graphite text-white text-[11px] font-extrabold rounded-xl">Export CSV</a>
        <form method="get" className="flex gap-2 ml-auto">
          <input type="hidden" name="segment" value={segment} />
          <input name="q" defaultValue={q} placeholder="Search name, email, phone…" className="px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm w-64" />
          <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Search</button>
        </form>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
              <tr><th className="py-3 px-4">Customer</th><th className="py-3 px-4">Phone</th><th className="py-3 px-4">City</th><th className="py-3 px-4">Orders</th><th className="py-3 px-4">Spent</th><th className="py-3 px-4">Tags</th><th className="py-3 px-4">Joined</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rows.map((c) => {
                const spent = spentBy.get(c.id) ?? 0;
                const city = c.orders.find((o) => o.city)?.city;
                return (
                  <tr key={c.id} className="hover:bg-brand-surface/50">
                    <td className="py-3 px-4">
                      <Link href={`/admin/customers/${c.id}`} className="font-extrabold hover:text-brand-red">{c.name}</Link>
                      <p className="text-[10px] text-gray-400">{c.email ?? "—"}</p>
                      {!c.isActive && <span className="text-[9px] font-extrabold text-gray-500 uppercase">Disabled</span>}
                      {c.blocked && <span className="text-[9px] font-extrabold text-red-600 uppercase">Blocked</span>}
                    </td>
                    <td className="py-3 px-4">{c.phone}</td>
                    <td className="py-3 px-4 text-gray-600">{city ?? "—"}</td>
                    <td className="py-3 px-4 font-bold">{c._count.orders}</td>
                    <td className="py-3 px-4 font-bold">{formatPKR(spent)}{vipSet.has(c.id) && <span className="ml-1 text-amber-500">★</span>}</td>
                    <td className="py-3 px-4 text-gray-500">{c.tags ?? "—"}</td>
                    <td className="py-3 px-4 text-gray-500">{c.createdAt.toLocaleDateString("en-PK")}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-gray-400">No customers found</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-brand-border">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={`/admin/customers?page=${n}&segment=${segment}${q ? `&q=${q}` : ""}`} className={`w-9 h-9 rounded-lg text-xs font-extrabold flex items-center justify-center ${n === page ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>{n}</Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
