import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Visitor Session" };

const EVENT_LABEL: Record<string, string> = {
  page_view: "Viewed page",
  product_view: "Viewed product",
  search: "Searched",
  add_to_cart: "Added to cart",
  remove_from_cart: "Removed from cart",
  view_cart: "Opened cart",
  initiate_checkout: "Started checkout",
  add_shipping: "Entered shipping info",
  add_payment: "Selected payment method",
  purchase: "Completed order",
  lead: "Became a lead",
  register: "Created account",
};

export default async function VisitorSessionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("reports");
  const { id } = await params;
  const session = await prisma.visitorSession.findUnique({ where: { id } });
  if (!session) notFound();

  const events = await prisma.visitorEvent.findMany({
    where: { sessionId: session.sessionId },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  const order = session.orderId
    ? await prisma.order.findUnique({ where: { id: session.orderId }, select: { id: true, orderNumber: true, total: true, status: true } })
    : null;

  const meta = [
    ["Device", `${session.deviceType ?? "—"} / ${session.browser ?? "—"} / ${session.os ?? "—"}`],
    ["Location", [session.city, session.country].filter(Boolean).join(", ") || "—"],
    ["Landing", session.landingPage ?? "—"],
    ["Referrer", session.referrer ?? "—"],
    ["First touch", [session.utmSource, session.utmMedium, session.utmCampaign].filter(Boolean).join(" / ") || "direct"],
    ["Last touch", [session.lastUtmSource, session.lastUtmMedium, session.lastUtmCampaign].filter(Boolean).join(" / ") || "direct"],
    ["Consent", session.consent],
    ["Pages", String(session.pageCount)],
    ["Duration", `${Math.round((session.lastSeen.getTime() - session.firstSeen.getTime()) / 1000)}s`],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Visitor Session</h1>
          <p className="text-sm text-gray-500 font-mono">{session.sessionId}</p>
        </div>
        <Link href="/admin/visitors" className="text-xs font-bold text-gray-500">← All visitors</Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {meta.map(([k, v]) => (
          <div key={k} className="bg-white border border-brand-border rounded-2xl p-3">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-gray-400">{k}</p>
            <p className="text-xs font-bold mt-0.5 break-words">{v}</p>
          </div>
        ))}
        {order && (
          <Link href={`/admin/orders/${order.id}`} className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 block">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-600">Order placed</p>
            <p className="text-xs font-bold mt-0.5 text-emerald-700">{order.orderNumber} — {formatPKR(order.total)}</p>
          </Link>
        )}
      </div>

      <div className="bg-white border border-brand-border rounded-3xl p-6">
        <h2 className="font-display font-extrabold text-sm mb-4">Journey Timeline</h2>
        <ol className="relative border-l-2 border-brand-border ml-2 space-y-4">
          {events.map((e, i) => (
            <li key={e.id} className="ml-4">
              <span className="absolute -left-[7px] mt-1 w-3 h-3 rounded-full bg-brand-red border-2 border-white" />
              <p className="text-xs font-bold">
                {i + 1}. {EVENT_LABEL[e.type] ?? e.type}
                {e.value ? ` — ${formatPKR(e.value)}` : ""}
              </p>
              <p className="text-[10px] text-gray-500">
                {e.page ?? ""} {e.productId ? `· product ${e.productId}` : ""}
              </p>
              <p className="text-[10px] text-gray-400">{e.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "medium" })}</p>
            </li>
          ))}
          {events.length === 0 && <p className="ml-4 text-sm text-gray-400">No events recorded</p>}
        </ol>
      </div>
    </div>
  );
}
