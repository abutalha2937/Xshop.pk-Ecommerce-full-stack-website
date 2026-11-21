import { prisma } from "@/lib/db";
import ProductForm from "@/components/admin/ProductForm";

export const metadata = { title: "New Product" };

export default async function NewProductPage() {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.brand.findMany(),
  ]);
  return (
    <div className="max-w-4xl">
      <h1 className="font-display font-extrabold text-2xl mb-6">Add New Product</h1>
      <ProductForm categories={categories} brands={brands} />
    </div>
  );
}
