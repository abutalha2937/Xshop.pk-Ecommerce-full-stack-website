import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { formatPKR } from "@/lib/utils";
import { OPEN_ORDER_STATUSES } from "@/lib/constants";
import { Package, Search, ChevronRight, ChevronLeft } from "lucide-react";
import { StatusPill } from "@/app/(site)/account/page";

export const metadata = { title: "My Orders" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "returned", label: "Returned" },
] as const;

const PAGE_SIZE = 10;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) return null; // layout guards

  const sp = await searchParams;
  const status = FILTERS.some((f) => f.key === sp.status) ? sp.status! : "all";
  const q = sp.q?.trim();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const where = {
    customerId: customer.id,
    ...(status === "active" ? { status: { in: [...OPEN_ORDER_STATUSES] } } : {}),
    ...(status !== "all" && status !== "active" ? { status } : {}),
    ...(q ? { orderNumber: { contains: q.toUpperCase() } } : {}),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: { include: { product: { select: { slug: true } } } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.order.count({ where }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const base = `/account/orders?status=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
          <Package className="w-6 h-6 text-brand-red" /> My Orders
          <span className="text-sm font-bold text-gray-400">({total})</span>
        </h1>
        <form method="get" className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Order # e.g. XSP-12345" className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm w-56" />
          <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5"><Search className="w-3.5 h-3.5" /> Search</button>
        </form>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {FILTERS.map((f) => (
          <Link key={f.key} href={`/account/orders?status=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${status === f.key ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border hover:border-brand-graphite"}`}>
            {f.label}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="bg-brand-surface border border-brand-border rounded-3xl p-12 text-center">
          <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-extrabold">{q ? "No orders match your search" : "No orders yet"}</p>
          <p className="text-xs text-gray-500 mt-1">Your orders will appear here once you make a purchase.</p>
          <Link href="/shop" className="mt-4 inline-block px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/account/orders/${o.id}`} className="block bg-white border border-brand-border rounded-2xl p-5 hover:border-brand-red/40 transition">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm">{o.orderNumber}</span>
                    <StatusPill status={o.status} />
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${o.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>{o.paymentMethod.toUpperCase()} · {o.paymentStatus}</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1.5 line-clamp-1">{o.items.map((i) => `${i.qty}× ${i.title}`).join(", ")}</p>
                  <p className="text-[11px] text-gray-400 mt-1">{o.createdAt.toLocaleString("en-PK")}</p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <div>
                    <p className="font-extrabold">{formatPKR(o.total)}</p>
                    <p className="text-[10px] text-gray-400">{o.items.length} item{o.items.length !== 1 ? "s" : ""}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {page > 1 && <Link href={`${base}&page=${page - 1}`} className="w-9 h-9 rounded-lg bg-brand-surface border border-brand-border flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></Link>}
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={`${base}&page=${n}`} className={`w-9 h-9 rounded-lg text-xs font-extrabold flex items-center justify-center ${n === page ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>{n}</Link>
          ))}
          {page < pages && <Link href={`${base}&page=${page + 1}`} className="w-9 h-9 rounded-lg bg-brand-surface border border-brand-border flex items-center justify-center"><ChevronRight className="w-4 h-4" /></Link>}
        </div>
      )}
    </div>
  );
}
