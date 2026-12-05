import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR, formatPkPhone } from "@/lib/utils";
import TicketReplyBox from "@/components/admin/TicketReplyBox";

export const metadata = { title: "Ticket Detail" };

export default async function AdminTicketPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers");
  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true, phone: true, email: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!ticket) notFound();
  const order = ticket.orderId
    ? await prisma.order.findUnique({ where: { id: ticket.orderId }, select: { id: true, orderNumber: true, status: true, total: true } })
    : null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link href="/admin/support" className="text-xs font-bold text-gray-500 hover:text-brand-red">← All tickets</Link>
        <div className="flex items-center gap-3 flex-wrap mt-1">
          <h1 className="font-display font-extrabold text-2xl">{ticket.ticketNumber}</h1>
          <span className="px-2.5 py-1 text-[10px] font-extrabold rounded-lg uppercase bg-brand-surface">{ticket.status.replace(/_/g, " ")}</span>
          <span className="px-2.5 py-1 text-[10px] font-extrabold rounded-lg uppercase bg-gray-100 text-gray-500">{ticket.category.replace(/_/g, " ")}</span>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          <Link href={`/admin/customers/${ticket.customer.id}`} className="font-bold hover:text-brand-red">{ticket.customer.name}</Link>
          {" "}· {formatPkPhone(ticket.customer.phone)}{ticket.customer.email ? ` · ${ticket.customer.email}` : ""}
          {order && <> · Order <Link href={`/admin/orders/${order.id}`} className="font-bold hover:text-brand-red">{order.orderNumber}</Link> ({order.status}, {formatPKR(order.total)})</>}
        </p>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-display font-extrabold">{ticket.subject}</h2>
      </div>

      <div className="space-y-3">
        {ticket.messages.map((m) => (
          <div key={m.id} className={`rounded-2xl p-4 max-w-[85%] ${m.authorType === "admin" ? "bg-brand-black text-white ml-auto" : "bg-white border border-brand-border"}`}>
            <p className={`text-[10px] font-bold uppercase mb-1 ${m.authorType === "admin" ? "text-white/60" : "text-gray-400"}`}>
              {m.authorType === "admin" ? "Staff" : ticket.customer.name} · {m.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}
            </p>
            <p className="text-sm whitespace-pre-wrap">{m.body}</p>
          </div>
        ))}
      </div>

      <TicketReplyBox ticketId={ticket.id} status={ticket.status} />
    </div>
  );
}
