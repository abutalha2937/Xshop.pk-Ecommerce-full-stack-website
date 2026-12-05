import { prisma } from "@/lib/db";
import { formatPKR } from "@/lib/utils";
import StockAdjustButton from "@/components/admin/StockAdjustButton";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Inventory" };

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requireAdmin("inventory");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const filter = sp.filter ?? "low";

  const products = await prisma.product.findMany({
    where: {
      ...(q ? { title: { contains: q } } : {}),
      ...(filter === "low" ? { stock: { lte: 5 } } : filter === "out" ? { stock: 0 } : {}),
    },
    include: {
      category: { select: { name: true } },
      variants: { where: { isActive: true } },
    },
    orderBy: { stock: "asc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Inventory</h1>
        <p className="text-sm text-gray-500">Stock levels &amp; adjustments (logged)</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <form method="get" className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <input name="q" defaultValue={q} placeholder="Search product..." className="px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm w-64" />
          <button className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Search</button>
        </form>
        {["low", "out", "all"].map((f) => (
          <a key={f} href={`/admin/inventory?filter=${f}${q ? `&q=${q}` : ""}`} className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold capitalize ${filter === f ? "bg-brand-graphite text-white" : "bg-white border border-brand-border"}`}>{f === "all" ? "All products" : f === "low" ? "Low stock (≤5)" : "Out of stock"}</a>
        ))}
      </div>
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
            <tr><th className="py-3 px-4">Product</th><th className="py-3 px-4">Category</th><th className="py-3 px-4">Price</th><th className="py-3 px-4">Stock</th><th className="py-3 px-4">Adjust</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-brand-surface/50">
                <td className="py-3 px-4 font-extrabold">{p.title}</td>
                <td className="py-3 px-4 text-gray-500">{p.category?.name ?? "—"}</td>
                <td className="py-3 px-4 font-bold">{formatPKR(p.price)}</td>
                <td className="py-3 px-4">
                  <span className={`font-extrabold ${p.stock === 0 ? "text-red-600" : p.stock <= p.lowStockAt ? "text-amber-600" : ""}`}>{p.stock}</span>
                  {p.variants.length > 0 && <span className="block text-[9px] text-gray-400">{p.variants.length} variants</span>}
                </td>
                <td className="py-3 px-4"><StockAdjustButton productId={p.id} /></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-gray-400">No products match</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
