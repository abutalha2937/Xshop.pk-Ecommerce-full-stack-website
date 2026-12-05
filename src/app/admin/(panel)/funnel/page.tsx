import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import RangePicker from "@/components/admin/RangePicker";
import { cookies } from "next/headers";

export const metadata = { title: "Conversion Funnel" };

const STAGES: { key: string; label: string; types: string[] }[] = [
  { key: "landed", label: "Landed", types: ["page_view", "product_view", "search", "add_to_cart", "view_cart", "initiate_checkout", "add_shipping", "add_payment", "purchase"] },
  { key: "viewed", label: "Viewed product", types: ["product_view"] },
  { key: "carted", label: "Added to cart", types: ["add_to_cart"] },
  { key: "opened_cart", label: "Opened cart", types: ["view_cart"] },
  { key: "checkout", label: "Started checkout", types: ["initiate_checkout"] },
  { key: "shipping", label: "Shipping info", types: ["add_shipping"] },
  { key: "payment", label: "Payment method", types: ["add_payment"] },
  { key: "ordered", label: "Completed order", types: ["purchase"] },
];

async function stageCounts(where: object): Promise<Map<string, number>> {
  const events = await prisma.visitorEvent.groupBy({
    by: ["type"],
    where,
    _count: { sessionId: true },
  });
  // distinct sessions per type
  const distinct = await prisma.visitorEvent.findMany({
    where,
    select: { type: true, sessionId: true },
    distinct: ["type", "sessionId"],
  });
  const map = new Map<string, Set<string>>();
  for (const e of distinct) {
    if (!map.has(e.type)) map.set(e.type, new Set());
    map.get(e.type)!.add(e.sessionId);
  }
  return new Map(Object.entries(Object.fromEntries([...map].map(([k, v]) => [k, v.size]))));
}

function pct(a: number, b: number) {
  return b > 0 ? Math.round((a / b) * 100) : 0;
}

export default async function AdminFunnelPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const rangeKey = sp.range ?? (await cookies()).get("admin_range_funnel")?.value ?? "7d";
  const days = rangeKey === "1d" ? 1 : rangeKey === "30d" ? 30 : rangeKey === "90d" ? 90 : 7;
  const since = new Date(Date.now() - days * 86400000);

  const counts = await stageCounts({ createdAt: { gte: since } });
  const countOf = (types: string[]) => types.reduce((s, t) => s + (counts.get(t) ?? 0), 0);
  const funnel = STAGES.map((s) => ({ ...s, n: countOf(s.types) }));
  const top = funnel[0].n || 1;

  // Breakdowns — by source / device over the same window
  const sessions = await prisma.visitorSession.findMany({
    where: { firstSeen: { gte: since } },
    select: { utmSource: true, deviceType: true, ordered: true, inCheckout: true, hasCart: true },
  });
  const bySource = new Map<string, { sessions: number; orders: number }>();
  const byDevice = new Map<string, { sessions: number; orders: number }>();
  for (const s of sessions) {
    const src = s.utmSource ?? "direct";
    const dev = s.deviceType ?? "unknown";
    for (const [map, key] of [[bySource, src], [byDevice, dev]] as const) {
      const row = map.get(key) ?? { sessions: 0, orders: 0 };
      row.sessions++; if (s.ordered) row.orders++;
      map.set(key, row);
    }
  }

  // Diagnostics — honest friction signals only (labeled as possible, not confirmed)
  const views = countOf(["product_view"]);
  const carts = countOf(["add_to_cart"]);
  const checkouts = countOf(["initiate_checkout"]);
  const orders = countOf(["purchase"]);
  const signals: { signal: string; evidence: string; severity: "high" | "medium" | "low" }[] = [];
  if (views > 20 && pct(carts, views) < 3) signals.push({ signal: "Possible product-page friction", evidence: `${views} product views → only ${pct(carts, views)}% add-to-cart`, severity: "high" });
  if (carts > 10 && pct(checkouts, carts) < 25) signals.push({ signal: "Possible cart/checkout friction (price, shipping surprise)", evidence: `${carts} carts → ${pct(checkouts, carts)}% started checkout`, severity: "high" });
  if (checkouts > 5 && pct(orders, checkouts) < 50) signals.push({ signal: "Possible checkout abandonment (form, payment, delivery)", evidence: `${checkouts} checkouts → ${pct(orders, checkouts)}% completed`, severity: "medium" });
  const mobile = byDevice.get("mobile");
  if (mobile && mobile.sessions > 10 && pct(mobile.orders, mobile.sessions) < pct(orders, sessions.length) / 2) signals.push({ signal: "Possible mobile UX friction", evidence: `mobile converts at ${pct(mobile.orders, mobile.sessions)}% vs site avg ${pct(orders, sessions.length)}%`, severity: "medium" });
  const paid = [...bySource.entries()].filter(([k]) => k !== "direct" && k !== "organic").reduce((s, [, v]) => s + v.sessions, 0);
  if (paid > 10 && orders === 0) signals.push({ signal: "Paid traffic not converting — check landing page / ad targeting", evidence: `${paid} campaign sessions → 0 orders`, severity: "high" });
  if (sessions.length > 20 && views === 0) signals.push({ signal: "Visitors landing but not viewing products", evidence: `${sessions.length} sessions → ${views} product views — check homepage/nav`, severity: "medium" });
  if (signals.length === 0) signals.push({ signal: "No major friction signals in this window", evidence: `${sessions.length} sessions, ${orders} orders`, severity: "low" });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Conversion Funnel</h1>
          <p className="text-sm text-gray-500">Where visitors drop off before ordering</p>
        </div>
        <RangePicker
          cookieName="admin_range_funnel"
          current={`${days}d`}
          options={[["1d", "Today"], ["7d", "7 days"], ["30d", "30 days"], ["90d", "90 days"]]}
        />
      </div>

      {/* Funnel */}
      <div className="bg-white border border-brand-border rounded-3xl p-6">
        <div className="space-y-2">
          {funnel.map((s, i) => {
            const prev = i > 0 ? funnel[i - 1].n : s.n;
            const drop = i > 0 ? 100 - pct(s.n, prev) : 0;
            return (
              <div key={s.key}>
                <div className="flex items-center gap-3">
                  <span className="w-40 text-[11px] font-bold">{s.label}</span>
                  <div className="flex-1 h-7 bg-brand-surface rounded-lg overflow-hidden">
                    <div className="h-full bg-brand-red rounded-lg transition-all" style={{ width: `${Math.max(pct(s.n, top), s.n ? 2 : 0)}%` }} />
                  </div>
                  <span className="w-16 text-right text-xs font-extrabold">{s.n}</span>
                  <span className="w-14 text-right text-[10px] text-gray-400">{pct(s.n, top)}%</span>
                  {i > 0 && <span className="w-16 text-right text-[10px] font-bold text-red-500">−{drop}%</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[
          { title: "By traffic source", data: bySource },
          { title: "By device", data: byDevice },
        ].map(({ title, data }) => (
          <div key={title} className="bg-white border border-brand-border rounded-3xl overflow-hidden">
            <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">{title}</h2>
            <table className="w-full text-xs">
              <thead><tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border"><th className="p-3">Source</th><th className="p-3">Sessions</th><th className="p-3">Orders</th><th className="p-3">Conv %</th></tr></thead>
              <tbody className="divide-y divide-brand-border">
                {[...data.entries()].sort((a, b) => b[1].sessions - a[1].sessions).slice(0, 10).map(([k, v]) => (
                  <tr key={k}><td className="p-3 font-bold">{k}</td><td className="p-3">{v.sessions}</td><td className="p-3">{v.orders}</td><td className="p-3 font-bold">{pct(v.orders, v.sessions)}%</td></tr>
                ))}
                {data.size === 0 && <tr><td colSpan={4} className="p-5 text-gray-400">No data yet</td></tr>}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {/* Diagnostics */}
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Why are visitors not ordering? — friction signals</h2>
        <div className="divide-y divide-brand-border">
          {signals.map((s, i) => (
            <div key={i} className="p-5 flex items-start gap-3">
              <span className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${s.severity === "high" ? "bg-red-100 text-red-600" : s.severity === "medium" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{s.severity}</span>
              <div>
                <p className="text-xs font-bold">{s.signal}</p>
                <p className="text-[11px] text-gray-500">{s.evidence}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="px-5 pb-4 text-[10px] text-gray-400">Signals are inferred from measurable drop-offs — possible friction, not confirmed reasons.</p>
      </div>
    </div>
  );
}
