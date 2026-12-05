import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";

export const metadata = { title: "Support Tickets" };

const STATUS_STYLE: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  in_progress: "bg-amber-100 text-amber-700",
  waiting_customer: "bg-blue-100 text-blue-700",
  resolved: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-100 text-gray-600",
};

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin("customers");
  const { status } = await searchParams;
  const where = status && status !== "all" ? { status } : {};
  const [tickets, counts] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: { customer: { select: { name: true, phone: true } }, messages: { select: { id: true } } },
    }),
    prisma.supportTicket.groupBy({ by: ["status"], _count: true }),
  ]);
  const openCount = counts.filter((c) => ["open", "in_progress", "waiting_customer"].includes(c.status)).reduce((s, c) => s + c._count, 0);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display font-extrabold text-2xl">Support Tickets</h1>
        <div className="flex gap-2">
          {["all", "open", "in_progress", "waiting_customer", "resolved", "closed"].map((s) => (
            <Link key={s} href={s === "all" ? "/admin/support" : `/admin/support?status=${s}`}
              className={`px-3 py-1.5 text-[10px] font-extrabold rounded-lg uppercase ${(status ?? "all") === s ? "bg-brand-black text-white" : "bg-white border border-brand-border text-gray-500"}`}>
              {s.replace(/_/g, " ")}
            </Link>
          ))}
        </div>
      </div>
      <p className="text-xs text-gray-500">{openCount} need{openCount === 1 ? "s" : ""} attention</p>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden divide-y divide-brand-border">
        {tickets.map((t) => (
          <Link key={t.id} href={`/admin/support/${t.id}`} className="flex items-center justify-between p-4 hover:bg-brand-surface/50 gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-extrabold">{t.ticketNumber}</p>
                <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded uppercase ${STATUS_STYLE[t.status] ?? "bg-gray-100 text-gray-600"}`}>{t.status.replace(/_/g, " ")}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">{t.category}</span>
              </div>
              <p className="text-xs font-semibold mt-0.5 truncate">{t.subject}</p>
              <p className="text-[11px] text-gray-500">{t.customer.name} • {t.customer.phone} • {t.messages.length} msg • {t.updatedAt.toLocaleDateString("en-PK")}</p>
            </div>
            <span className="text-gray-300 shrink-0">›</span>
          </Link>
        ))}
        {tickets.length === 0 && <p className="p-8 text-center text-sm text-gray-400">No tickets</p>}
      </div>
    </div>
  );
}
