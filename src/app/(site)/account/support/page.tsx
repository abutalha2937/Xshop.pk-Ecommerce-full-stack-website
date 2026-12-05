import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { LifeBuoy, ChevronRight } from "lucide-react";
import TicketForm from "@/components/account/TicketForm";

export const metadata = { title: "Help & Support" };

const STATUS_META: Record<string, string> = {
  open: "bg-amber-100 text-amber-700",
  in_progress: "bg-blue-100 text-blue-700",
  waiting_customer: "bg-violet-100 text-violet-700",
  resolved: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-200 text-gray-600",
};

export default async function SupportPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const [tickets, myOrders] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { customerId: customer.id },
      include: { _count: { select: { messages: true } } },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    prisma.order.findMany({ where: { customerId: customer.id }, select: { id: true, orderNumber: true }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <LifeBuoy className="w-6 h-6 text-brand-red" /> Help &amp; Support
      </h1>

      <div className="grid sm:grid-cols-3 gap-3">
        <Link href="/faq" className="bg-white border border-brand-border rounded-2xl p-4 hover:border-brand-red transition text-center">
          <p className="font-extrabold text-sm">FAQs</p><p className="text-[11px] text-gray-500 mt-0.5">Common questions</p>
        </Link>
        <Link href="/track-order" className="bg-white border border-brand-border rounded-2xl p-4 hover:border-brand-red transition text-center">
          <p className="font-extrabold text-sm">Track Order</p><p className="text-[11px] text-gray-500 mt-0.5">Live shipment status</p>
        </Link>
        <Link href="/account/returns" className="bg-white border border-brand-border rounded-2xl p-4 hover:border-brand-red transition text-center">
          <p className="font-extrabold text-sm">Returns</p><p className="text-[11px] text-gray-500 mt-0.5">14-day return window</p>
        </Link>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm mb-3">New Support Ticket</h2>
        <TicketForm orders={myOrders} />
      </div>

      {tickets.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-extrabold text-sm">My Tickets</h2>
          {tickets.map((t) => (
            <Link key={t.id} href={`/account/support/${t.id}`} className="flex items-center justify-between gap-4 bg-white border border-brand-border rounded-2xl p-4 hover:border-brand-red transition">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-sm">{t.ticketNumber}</span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold capitalize ${STATUS_META[t.status] ?? "bg-gray-100 text-gray-600"}`}>{t.status.replace(/_/g, " ")}</span>
                  <span className="text-[10px] font-bold uppercase text-gray-400">{t.category}</span>
                </div>
                <p className="text-xs text-gray-600 mt-1 truncate">{t.subject}</p>
              </div>
              <div className="text-right shrink-0 flex items-center gap-3">
                <div>
                  <p className="text-[10px] text-gray-400">{t._count.messages} message{t._count.messages !== 1 ? "s" : ""}</p>
                  <p className="text-[10px] text-gray-400">{t.updatedAt.toLocaleDateString("en-PK")}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
