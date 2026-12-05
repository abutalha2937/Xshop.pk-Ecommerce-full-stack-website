import { prisma } from "@/lib/db";
import CategoryForm from "@/components/admin/CategoryForm";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "New Category" };

export default async function NewCategoryPage() {
  await requireAdmin("categories");
  const parents = await prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return <CategoryForm parents={parents} />;
}
