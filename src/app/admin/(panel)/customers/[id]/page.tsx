import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import CustomerEditor from "@/components/admin/CustomerEditor";
import { CreditIssueForm, DeletionActions } from "@/components/admin/CreditIssueForm";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Customer Detail" };

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers");
  const { id } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      addresses: { orderBy: { isDefault: "desc" } },
      orders: { orderBy: { createdAt: "desc" }, include: { items: { select: { qty: true } } } },
      walletTxns: { orderBy: { createdAt: "desc" }, take: 15 },
      loyaltyTxns: { orderBy: { createdAt: "desc" }, take: 10 },
      tickets: { orderBy: { updatedAt: "desc" }, take: 10 },
      deletionRequest: true,
    },
  });
  if (!customer) notFound();

  const validOrders = customer.orders.filter((o) => !["cancelled", "returned", "refunded", "failed_delivery"].includes(o.status));
  const totalSpent = validOrders.reduce((s, o) => s + o.total, 0);
  const aov = validOrders.length ? Math.round(totalSpent / validOrders.length) : 0;
  const lastOrder = customer.orders[0];
  const tags = (customer.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/customers" className="text-xs font-bold text-gray-500 hover:text-brand-red">← All customers</Link>
          <h1 className="font-display font-extrabold text-2xl">{customer.name}</h1>
          <p className="text-xs text-gray-500">Joined {customer.createdAt.toLocaleDateString("en-PK", { dateStyle: "medium" })}{customer.lastLoginAt ? ` • last login ${customer.lastLoginAt.toLocaleDateString("en-PK")}` : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          {tags.map((t) => <span key={t} className="px-2.5 py-1 bg-indigo-100 text-indigo-700 text-[10px] font-extrabold rounded-lg uppercase">{t}</span>)}
          <span className={`px-3 py-1.5 text-xs font-extrabold rounded-xl uppercase ${customer.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
            {customer.isActive ? "Active" : "Blocked"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Orders", value: customer.orders.length },
          { label: "Total Spent", value: formatPKR(totalSpent) },
          { label: "Avg Order", value: formatPKR(aov) },
          { label: "Last Order", value: lastOrder ? lastOrder.createdAt.toLocaleDateString("en-PK", { day: "numeric", month: "short" }) : "—" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-brand-border rounded-2xl p-4">
            <p className="font-display font-extrabold text-lg">{s.value}</p>
            <p className="text-[10px] text-gray-500 font-semibold">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
            <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Orders ({customer.orders.length})</h2>
            <div className="divide-y divide-brand-border">
              {customer.orders.map((o) => (
                <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between p-4 hover:bg-brand-surface/50">
                  <div>
                    <p className="text-sm font-extrabold">{o.orderNumber}</p>
                    <p className="text-[11px] text-gray-500">{o.items.reduce((s, i) => s + i.qty, 0)} item(s) • {o.city} • {o.createdAt.toLocaleDateString("en-PK")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold">{formatPKR(o.total)}</p>
                    <p className="text-[10px] font-bold capitalize text-gray-500">{o.status.replace(/_/g, " ")}</p>
                  </div>
                </Link>
              ))}
              {customer.orders.length === 0 && <p className="p-5 text-sm text-gray-400">No orders yet</p>}
            </div>
          </div>

          <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
            <h2 className="font-display font-extrabold">Saved Addresses ({customer.addresses.length})</h2>
            {customer.addresses.map((a) => (
              <div key={a.id} className="text-xs border border-brand-border rounded-xl p-3">
                <p className="font-extrabold">{a.label ?? "Address"}{a.isDefault && <span className="ml-2 text-emerald-600">Default</span>}</p>
                <p className="text-gray-600">{a.address}{a.area ? `, ${a.area}` : ""}, {a.city}</p>
              </div>
            ))}
            {customer.addresses.length === 0 && <p className="text-sm text-gray-400">No saved addresses</p>}
          </div>

          {/* Wallet + loyalty */}
          <div className="bg-white border border-brand-border rounded-3xl p-5">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
              <h2 className="font-display font-extrabold">Wallet &amp; Loyalty</h2>
              <p className="text-xs font-bold">Credit: {formatPKR(customer.storeCredit)} · Points: {customer.loyaltyPoints}</p>
            </div>
            <CreditIssueForm customerId={customer.id} />
            {customer.walletTxns.length > 0 && (
              <div className="mt-3 divide-y divide-brand-border max-h-56 overflow-y-auto">
                {customer.walletTxns.map((t) => (
                  <div key={t.id} className="py-2 flex justify-between text-xs">
                    <span className="capitalize font-bold">{t.type.replace(/_/g, " ")} <span className="font-normal text-gray-500">— {t.reason}</span></span>
                    <span className={`font-extrabold ${t.amount >= 0 ? "text-emerald-600" : "text-red-500"}`}>{t.amount >= 0 ? "+" : ""}{formatPKR(t.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Support tickets */}
          {customer.tickets.length > 0 && (
            <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
              <h2 className="font-display font-extrabold p-5 border-b border-brand-border">Support Tickets ({customer.tickets.length})</h2>
              <div className="divide-y divide-brand-border">
                {customer.tickets.map((t) => (
                  <Link key={t.id} href={`/admin/support/${t.id}`} className="flex items-center justify-between p-4 hover:bg-brand-surface/50">
                    <div>
                      <p className="text-sm font-extrabold">{t.ticketNumber}</p>
                      <p className="text-[11px] text-gray-500 truncate">{t.subject}</p>
                    </div>
                    <span className="text-[10px] font-bold capitalize text-gray-500">{t.status.replace(/_/g, " ")}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Deletion request */}
          {customer.deletionRequest?.status === "pending" && (
            <div className="bg-amber-50 border border-amber-300 rounded-3xl p-5">
              <h2 className="font-display font-extrabold text-amber-800">Deletion Request Pending</h2>
              <p className="text-xs text-amber-700 mt-1">Requested {customer.deletionRequest.requestedAt.toLocaleString("en-PK")}{customer.deletionRequest.reason ? ` — "${customer.deletionRequest.reason}"` : ""}</p>
              <p className="text-[11px] text-amber-700 mt-2">Approving anonymizes the profile (name, email, phone, addresses, sessions) — order and financial records are preserved.</p>
              <DeletionActions customerId={customer.id} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-2">
            <h2 className="font-display font-extrabold">Contact</h2>
            <p className="text-xs text-gray-600">📞 {formatPkPhone(customer.phone)}</p>
            {customer.email && <p className="text-xs text-gray-600 break-all">✉️ {customer.email}</p>}
          </div>
          <CustomerEditor id={customer.id} notes={customer.notes} tags={customer.tags} isActive={customer.isActive} blocked={customer.blocked} blockedReason={customer.blockedReason} />
        </div>
      </div>
    </div>
  );
}
