import { prisma } from "@/lib/db";
import CategoryForm from "@/components/admin/CategoryForm";

export const metadata = { title: "New Category" };

export default async function NewCategoryPage() {
  const parents = await prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return <CategoryForm parents={parents} />;
}
