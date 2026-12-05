import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPKR, discountPct } from "@/lib/utils";
import ProductBulkBar from "@/components/admin/ProductBulkBar";
import ProductRowActions from "@/components/admin/ProductRowActions";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireAdmin("products.read");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const status = sp.status;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const PAGE_SIZE = 20;

  const where = {
    ...(status && status !== "all" ? { status } : {}),
    ...(q ? { OR: [{ title: { contains: q } }, { sku: { contains: q } }] } : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { variants: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.product.count({ where }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Products</h1>
          <p className="text-sm text-gray-500">{total} total</p>
        </div>
        <Link href="/admin/products/new" className="h-9 px-4 inline-flex items-center justify-center bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl transition shadow-sm">
          + Add Product
        </Link>
      </div>

      <form method="get" className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search title or SKU..." className="h-9 px-3.5 bg-white border border-brand-border rounded-xl text-sm w-64" />
        <select name="status" defaultValue={status ?? "all"} className="h-9 px-3.5 bg-white border border-brand-border rounded-xl text-sm">
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <button className="h-9 px-4 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl transition">Filter</button>
      </form>

      <ProductBulkBar />

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[800px]">
            <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
              <tr>
                <th className="py-3 px-4 w-8"><input type="checkbox" id="selectAll" className="accent-brand-red" /></th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Flags</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-surface/50">
                  <td className="py-3 px-4"><input type="checkbox" className="prod-check accent-brand-red" value={p.id} /></td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0]?.url ?? ""} alt="" className="w-10 h-10 rounded-lg object-cover bg-brand-surface border border-brand-border" />
                      <div>
                        <Link href={`/admin/products/${p.id}`} className="font-extrabold hover:text-brand-red line-clamp-1">{p.title}</Link>
                        <p className="text-[10px] text-gray-400">{p.sku ?? "no SKU"} • {p._count.variants} variants</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{p.category?.name ?? "—"}</td>
                  <td className="py-3 px-4 font-bold">
                    {formatPKR(p.price)}
                    {p.compareAtPrice && p.compareAtPrice > p.price && (
                      <span className="block text-[10px] text-gray-400 line-through">{formatPKR(p.compareAtPrice)} (-{discountPct(p.price, p.compareAtPrice)}%)</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={p.stock <= p.lowStockAt ? "text-amber-600 font-bold" : "font-bold"}>{p.stock}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${
                      p.status === "published" ? "bg-emerald-100 text-emerald-700" : p.status === "draft" ? "bg-amber-100 text-amber-700" : "bg-gray-200 text-gray-600"
                    }`}>{p.status}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1">
                      {p.isFeatured && <span className="px-1.5 py-0.5 bg-brand-red/10 text-brand-red text-[9px] font-extrabold rounded">FEAT</span>}
                      {p.isBestSeller && <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-extrabold rounded">BS</span>}
                      {p.isNewArrival && <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-extrabold rounded">NEW</span>}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <ProductRowActions id={p.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-brand-border">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={`/admin/products?page=${n}${q ? `&q=${q}` : ""}${status ? `&status=${status}` : ""}`} className={`w-9 h-9 rounded-lg text-xs font-extrabold flex items-center justify-center ${n === page ? "bg-brand-graphite text-white" : "bg-brand-surface border border-brand-border"}`}>{n}</Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
