import { redirect } from "next/navigation";
import OrdersList from "@/components/admin/OrdersList";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/constants";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin("orders.read");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  // Canonical clean URLs — /admin/orders/cancelled, not ?status=cancelled.
  // Old query links/bookmarks forward permanently.
  if (sp.status && sp.status !== "all") {
    if ((ORDER_STATUSES as readonly string[]).includes(sp.status)) {
      redirect(`/admin/orders/${sp.status}${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    }
    redirect("/admin/orders");
  }

  return <OrdersList q={q} page={page} basePath="/admin/orders" />;
}
