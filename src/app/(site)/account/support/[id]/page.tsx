import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { ChevronLeft, LifeBuoy } from "lucide-react";
import TicketReply from "@/components/account/TicketReply";

export const metadata = { title: "Support Ticket" };

const STATUS_META: Record<string, string> = {
  open: "bg-amber-100 text-amber-700",
  in_progress: "bg-blue-100 text-blue-700",
  waiting_customer: "bg-violet-100 text-violet-700",
  resolved: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-200 text-gray-600",
};

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) return null;
  const { id } = await params;

  const ticket = await prisma.supportTicket.findFirst({
    where: { id, customerId: customer.id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!ticket) notFound();
  const order = ticket.orderId
    ? await prisma.order.findUnique({ where: { id: ticket.orderId }, select: { orderNumber: true } })
    : null;

  return (
    <div className="space-y-5 max-w-2xl">
      <Link href="/account/support" className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-brand-red"><ChevronLeft className="w-4 h-4" /> Back to support</Link>

      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <LifeBuoy className="w-5 h-5 text-brand-red" />
          <h1 className="font-display font-extrabold text-lg">{ticket.ticketNumber}</h1>
          <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold capitalize ${STATUS_META[ticket.status] ?? "bg-gray-100 text-gray-600"}`}>{ticket.status.replace(/_/g, " ")}</span>
        </div>
        <p className="text-sm font-bold mt-2">{ticket.subject}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">
          {ticket.category} · opened {ticket.createdAt.toLocaleString("en-PK")}
          {order && <> · Order <span className="font-bold text-brand-graphite">{order.orderNumber}</span></>}
        </p>
      </div>

      <div className="space-y-3">
        {ticket.messages.map((m) => (
          <div key={m.id} className={`max-w-[85%] p-4 rounded-2xl ${m.authorType === "customer" ? "ml-auto bg-brand-graphite text-white" : "bg-white border border-brand-border"}`}>
            <p className="text-xs whitespace-pre-wrap">{m.body}</p>
            <p className={`text-[9px] mt-1.5 ${m.authorType === "customer" ? "text-white/60" : "text-gray-400"}`}>
              {m.authorType === "customer" ? "You" : "Support"} · {m.createdAt.toLocaleString("en-PK")}
            </p>
          </div>
        ))}
      </div>

      {ticket.status === "closed" ? (
        <p className="text-xs text-gray-500 text-center py-3">This ticket is closed. Open a new ticket if you need more help.</p>
      ) : (
        <TicketReply ticketId={ticket.id} />
      )}
    </div>
  );
}
