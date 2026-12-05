import Link from "next/link";
import { prisma } from "@/lib/db";
import DeleteCategoryButton from "@/components/admin/DeleteCategoryButton";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await requireAdmin("categories");
  const categories = await prisma.category.findMany({
    include: { parent: { select: { name: true } }, _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-2xl">Categories</h1>
        <Link href="/admin/categories/new" className="px-4 py-2.5 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl">+ Add Category</Link>
      </div>
      <div className="bg-white border border-brand-border rounded-3xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="bg-brand-surface border-b border-brand-border text-gray-500 uppercase">
            <tr><th className="py-3 px-4">Name</th><th className="py-3 px-4">Slug</th><th className="py-3 px-4">Parent</th><th className="py-3 px-4">Products</th><th className="py-3 px-4">Nav</th><th className="py-3 px-4">Active</th><th className="py-3 px-4">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-brand-surface/50">
                <td className="py-3 px-4 font-extrabold">{c.name}</td>
                <td className="py-3 px-4 text-gray-500">/{c.slug}</td>
                <td className="py-3 px-4 text-gray-500">{c.parent?.name ?? "—"}</td>
                <td className="py-3 px-4 font-bold">{c._count.products}</td>
                <td className="py-3 px-4">{c.showInNav ? "✓" : "—"}</td>
                <td className="py-3 px-4">{c.isActive ? "✓" : "—"}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <Link href={`/admin/categories/${c.id}`} className="px-2.5 py-1.5 bg-brand-surface border border-brand-border rounded-lg font-bold hover:border-brand-graphite">Edit</Link>
                    <DeleteCategoryButton id={c.id} name={c.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
