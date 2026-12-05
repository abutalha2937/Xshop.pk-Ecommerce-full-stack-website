import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import RangePicker from "@/components/admin/RangePicker";
import { cookies } from "next/headers";

export const metadata = { title: "Traffic Sources" };

function pct(a: number, b: number) {
  return b > 0 ? ((a / b) * 100).toFixed(1) : "0";
}

export default async function AdminTrafficPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const rangeKey = sp.range ?? (await cookies()).get("admin_range_traffic")?.value ?? "7d";
  const days = rangeKey === "30d" ? 30 : rangeKey === "90d" ? 90 : 7;
  const since = new Date(Date.now() - days * 86400000);

  const [sessions, orders] = await Promise.all([
    prisma.visitorSession.findMany({
      where: { firstSeen: { gte: since } },
      select: { utmSource: true, utmCampaign: true, hasCart: true, inCheckout: true, ordered: true, landingPage: true },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { total: true, utmSource: true, lastUtmSource: true, utmCampaign: true, lastUtmCampaign: true },
    }),
  ]);

  const bySource = new Map<string, { sessions: number; carts: number; checkouts: number; orders: number; revenue: number }>();
  const byCampaign = new Map<string, { sessions: number; orders: number; revenue: number }>();
  const byLanding = new Map<string, number>();
  const get = (k: string) => bySource.get(k) ?? { sessions: 0, carts: 0, checkouts: 0, orders: 0, revenue: 0 };

  for (const s of sessions) {
    const src = s.utmSource ?? "direct/organic";
    const row = get(src);
    row.sessions++;
    if (s.hasCart) row.carts++;
    if (s.inCheckout) row.checkouts++;
    if (s.ordered) row.orders++;
    bySource.set(src, row);
    if (s.utmCampaign) {
      const c = byCampaign.get(s.utmCampaign) ?? { sessions: 0, orders: 0, revenue: 0 };
      c.sessions++; byCampaign.set(s.utmCampaign, c);
    }
    if (s.landingPage) byLanding.set(s.landingPage, (byLanding.get(s.landingPage) ?? 0) + 1);
  }
  // Revenue joins by last-touch source primarily (closer to the sale).
  for (const o of orders) {
    const src = o.lastUtmSource ?? o.utmSource ?? "direct/organic";
    const row = get(src);
    row.revenue += o.total;
    bySource.set(src, row);
    if (o.lastUtmCampaign ?? o.utmCampaign) {
      const key = (o.lastUtmCampaign ?? o.utmCampaign)!;
      const c = byCampaign.get(key) ?? { sessions: 0, orders: 0, revenue: 0 };
      c.revenue += o.total; c.orders++; byCampaign.set(key, c);
    }
  }

  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Traffic Sources</h1>
          <p className="text-sm text-gray-500">Which channels drive visitors, carts, checkouts and orders — {formatPKR(totalRevenue)} total revenue in window</p>
        </div>
        <RangePicker
          cookieName="admin_range_traffic"
          current={`${days}d`}
          options={[["7d", "7 days"], ["30d", "30 days"], ["90d", "90 days"]]}
        />
      </div>

      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">By source (first-touch sessions / last-touch revenue)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                <th className="p-3">Source</th><th className="p-3">Sessions</th><th className="p-3">Carts</th>
                <th className="p-3">Checkouts</th><th className="p-3">Orders</th><th className="p-3">Revenue</th><th className="p-3">Conv %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {[...bySource.entries()].sort((a, b) => b[1].revenue - a[1].revenue || b[1].sessions - a[1].sessions).map(([src, v]) => (
                <tr key={src}>
                  <td className="p-3 font-bold">{src}</td>
                  <td className="p-3">{v.sessions}</td><td className="p-3">{v.carts}</td>
                  <td className="p-3">{v.checkouts}</td><td className="p-3 font-bold">{v.orders}</td>
                  <td className="p-3 font-bold">{formatPKR(v.revenue)}</td>
                  <td className="p-3">{pct(v.orders, v.sessions)}%</td>
                </tr>
              ))}
              {bySource.size === 0 && <tr><td colSpan={7} className="p-5 text-gray-400">No traffic yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Top campaigns</h2>
          <table className="w-full text-xs">
            <thead><tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border"><th className="p-3">Campaign</th><th className="p-3">Sessions</th><th className="p-3">Orders</th><th className="p-3">Revenue</th></tr></thead>
            <tbody className="divide-y divide-brand-border">
              {[...byCampaign.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 15).map(([c, v]) => (
                <tr key={c}><td className="p-3 font-bold">{c}</td><td className="p-3">{v.sessions}</td><td className="p-3">{v.orders}</td><td className="p-3">{formatPKR(v.revenue)}</td></tr>
              ))}
              {byCampaign.size === 0 && <tr><td colSpan={4} className="p-5 text-gray-400">No campaign traffic yet</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Top landing pages</h2>
          <table className="w-full text-xs">
            <thead><tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border"><th className="p-3">Page</th><th className="p-3">Sessions</th></tr></thead>
            <tbody className="divide-y divide-brand-border">
              {[...byLanding.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([p, n]) => (
                <tr key={p}><td className="p-3 font-mono text-[11px]">{p}</td><td className="p-3">{n}</td></tr>
              ))}
              {byLanding.size === 0 && <tr><td colSpan={2} className="p-5 text-gray-400">No data yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
