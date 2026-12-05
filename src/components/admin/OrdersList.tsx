import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import { ORDER_STATUSES, ORDER_STATUS_META, type OrderStatus } from "@/lib/constants";

const PAGE_SIZE = 20;

// Shared orders table. Rendered by /admin/orders (all) and by
// /admin/orders/[id] when the segment is a status slug (e.g. /admin/orders/cancelled),
// so filters get clean path URLs instead of ?status= query params.
export default async function OrdersList({
  status,
  q,
  page,
  basePath,
}: {
  status?: string;
  q?: string;
  page: number;
  basePath: string;
}) {
  const where = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q } }, { guestName: { contains: q } }, { guestPhone: { contains: q } }] } : {}),
  };

  const [orders, total, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: { take: 2 }, customer: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const countMap = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const qSuffix = q ? `&q=${encodeURIComponent(q)}` : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Orders</h1>
        <p className="text-sm text-gray-500">
          {total} orders{status ? ` · ${ORDER_STATUS_META[status as OrderStatus]?.label ?? status.replace(/_/g, " ")}` : ""}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/orders" className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${!status ? "bg-brand-graphite text-white" : "bg-white border border-brand-border"}`}>
          All ({Object.values(countMap).reduce((a, b) => a + b, 0)})
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders/${s}`} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold capitalize ${status === s ? "bg-brand-graphite text-white" : "bg-white border border-brand-border"}`}>
            {ORDER_STATUS_META[s]?.label ?? s.replace(/_/g, " ")} ({countMap[s] ?? 0})
          </Link>
        ))}
      </div>

      <form method="get" action={basePath} className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Order #, name or phone..." className="px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm w-72" />
        <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Search</button>
      </form>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-brand-surface/50">
                  <td className="py-3 px-4">
                    <Link href={`/admin/orders/${o.id}`} className="font-extrabold text-brand-red hover:underline">{o.orderNumber}</Link>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold">{o.guestName ?? o.customer?.name ?? "—"}</p>
                    <p className="text-[10px] text-gray-400">{o.guestPhone ?? ""}</p>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{o.city}</td>
                  <td className="py-3 px-4 text-gray-600">{o.items.reduce((a, i) => a + i.qty, 0)} item(s)</td>
                  <td className="py-3 px-4 font-extrabold">{formatPKR(o.total)}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${o.paymentMethod === "cod" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${ORDER_STATUS_META[o.status as OrderStatus]?.badge ?? "bg-amber-100 text-amber-700"}`}>
                      {ORDER_STATUS_META[o.status as OrderStatus]?.label ?? o.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{o.createdAt.toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={8} className="py-10 text-center text-gray-400">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-brand-border">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={`${basePath}?page=${n}${qSuffix}`} className={`w-9 h-9 rounded-lg text-xs font-extrabold flex items-center justify-center ${n === page ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>{n}</Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
