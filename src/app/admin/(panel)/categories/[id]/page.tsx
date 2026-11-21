import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import CategoryForm from "@/components/admin/CategoryForm";

export const metadata = { title: "Edit Category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [category, parents] = await Promise.all([
    prisma.category.findUnique({ where: { id } }),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!category) notFound();
  return <CategoryForm category={category} parents={parents} />;
}
