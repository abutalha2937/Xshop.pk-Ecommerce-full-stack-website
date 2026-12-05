import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import AbandonedActions from "@/components/admin/AbandonedActions";

export const metadata = { title: "Abandoned Carts" };

export default async function AdminAbandonedPage() {
  await requireAdmin("orders");
  const staleMin = 30;
  const staleBefore = new Date(Date.now() - staleMin * 60_000);

  // Abandoned = cart with items, no activity for 30min+, items still present.
  // A recovered cart keeps its flag; orders placed clear items anyway.
  const carts = await prisma.cart.findMany({
    where: { updatedAt: { lt: staleBefore }, items: { some: {} } },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      customer: { select: { name: true, phone: true, email: true } },
      items: { include: { product: { select: { title: true, price: true } }, variant: { select: { name: true, price: true } } } },
    },
  });

  const enriched = carts.map((c) => ({
    ...c,
    value: c.items.reduce((s, i) => s + i.qty * (i.variant?.price ?? i.product.price), 0),
    itemCount: c.items.reduce((s, i) => s + i.qty, 0),
  }));
  const totalValue = enriched.reduce((s, c) => s + c.value, 0);
  const recovered = await prisma.cart.count({ where: { recoveryStatus: "recovered" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Abandoned Carts</h1>
        <p className="text-sm text-gray-500">Carts with no activity for {staleMin}+ minutes — {enriched.length} open, {formatPKR(totalValue)} at stake, {recovered} recovered</p>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <div className="divide-y divide-brand-border">
          {enriched.map((c) => (
            <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-56">
                <p className="text-xs font-extrabold">
                  {c.customer?.name ?? "Guest"}
                  {c.customer?.phone ? ` — ${c.customer.phone}` : ""}
                </p>
                <p className="text-[10px] text-gray-500">
                  {c.itemCount} item{c.itemCount === 1 ? "" : "s"} — {c.items.slice(0, 3).map((i) => i.product.title).join(", ")}{c.items.length > 3 ? ` +${c.items.length - 3} more` : ""}
                </p>
                <p className="text-[10px] text-gray-400">
                  Last active {c.updatedAt.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}
                  {c.recoveredOrderId ? " · became an order" : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display font-extrabold">{formatPKR(c.value)}</span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                  c.recoveryStatus === "recovered" ? "bg-emerald-100 text-emerald-700"
                  : c.recoveryStatus === "sent" ? "bg-blue-100 text-blue-700"
                  : c.recoveryStatus === "link_created" ? "bg-amber-100 text-amber-700"
                  : "bg-gray-100 text-gray-500"
                }`}>{c.recoveryStatus === "none" ? "open" : c.recoveryStatus.replace("_", " ")}</span>
                <AbandonedActions cartId={c.id} hasPhone={!!c.customer?.phone} status={c.recoveryStatus} />
              </div>
            </div>
          ))}
          {enriched.length === 0 && <p className="p-8 text-center text-sm text-gray-400">No abandoned carts right now</p>}
        </div>
      </div>
      <p className="text-[10px] text-gray-400">Recovery: create a link → share via WhatsApp/notification (only when the customer gave contact consent). Do not send unsolicited marketing messages.</p>
    </div>
  );
}
