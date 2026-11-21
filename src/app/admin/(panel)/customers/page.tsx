import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const PAGE_SIZE = 25;
  const where = q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {};

  const [customers, total, stats] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
    prisma.customer.aggregate({ _count: true }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Customers</h1>
        <p className="text-sm text-gray-500">{stats._count} registered accounts</p>
      </div>
      <form method="get" className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, email or phone..." className="px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm w-72" />
        <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Search</button>
      </form>
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
            <tr><th className="py-3 px-4">Customer</th><th className="py-3 px-4">Phone</th><th className="py-3 px-4">City</th><th className="py-3 px-4">Orders</th><th className="py-3 px-4">Joined</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-brand-surface/50">
                <td className="py-3 px-4">
                  <p className="font-extrabold">{c.name}</p>
                  <p className="text-[10px] text-gray-400">{c.email}</p>
                </td>
                <td className="py-3 px-4">{c.phone}</td>
                <td className="py-3 px-4 text-gray-600">—</td>
                <td className="py-3 px-4 font-bold">{c._count.orders}</td>
                <td className="py-3 px-4 text-gray-500">{c.createdAt.toLocaleDateString("en-PK")}</td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-gray-400">No customers found</td></tr>}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-brand-border">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={`/admin/customers?page=${n}${q ? `&q=${q}` : ""}`} className={`w-9 h-9 rounded-lg text-xs font-extrabold flex items-center justify-center ${n === page ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>{n}</Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
