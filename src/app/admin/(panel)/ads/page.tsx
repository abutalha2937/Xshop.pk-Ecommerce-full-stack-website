import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import { formatPKR } from "@/lib/utils";
import AdInsightForm from "@/components/admin/AdInsightForm";
import RangePicker from "@/components/admin/RangePicker";
import { cookies } from "next/headers";

export const metadata = { title: "Ad Performance" };

// Map UTM sources → ad platforms for first-party attribution.
const SRC_TO_PLATFORM: Record<string, string> = {
  facebook: "meta", instagram: "meta", meta: "meta", fb: "meta",
  google: "google", gclid: "google", youtube: "google",
  tiktok: "tiktok",
  snapchat: "snap", snap: "snap",
};

export default async function AdminAdsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("reports");
  const sp = await searchParams;
  const rangeKey = sp.range ?? (await cookies()).get("admin_range_ads")?.value ?? "7d";
  const days = rangeKey === "today" ? 1 : rangeKey === "30d" ? 30 : rangeKey === "month" ? 31 : 7;
  const since = new Date(Date.now() - days * 86400000);

  const [insights, orders, sessions] = await Promise.all([
    prisma.adInsight.findMany({ where: { date: { gte: since } }, orderBy: { date: "desc" }, take: 200 }),
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { notIn: ["cancelled"] } },
      select: { total: true, utmSource: true, lastUtmSource: true, createdAt: true },
    }),
    prisma.visitorSession.groupBy({ by: ["utmSource"], _count: true, where: { firstSeen: { gte: since } } }),
  ]);

  // --- Store-confirmed metrics (first-party) ---
  const storeByPlatform = new Map<string, { orders: number; revenue: number; sessions: number }>();
  for (const g of sessions) {
    const p = SRC_TO_PLATFORM[(g.utmSource ?? "").toLowerCase()] ?? null;
    if (!p) continue;
    const row = storeByPlatform.get(p) ?? { orders: 0, revenue: 0, sessions: 0 };
    row.sessions += g._count;
    storeByPlatform.set(p, row);
  }
  for (const o of orders) {
    const p = SRC_TO_PLATFORM[(o.utmSource ?? o.lastUtmSource ?? "").toLowerCase()] ?? null;
    if (!p) continue;
    const row = storeByPlatform.get(p) ?? { orders: 0, revenue: 0, sessions: 0 };
    row.orders++; row.revenue += o.total;
    storeByPlatform.set(p, row);
  }
  const unattributedRevenue = orders.filter((o) => !o.utmSource && !o.lastUtmSource).reduce((s, o) => s + o.total, 0);
  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);

  // --- Platform-reported metrics ---
  const repByPlatform = new Map<string, { spend: number; impressions: number; clicks: number; purchases: number; revenue: number }>();
  for (const i of insights) {
    const row = repByPlatform.get(i.platform) ?? { spend: 0, impressions: 0, clicks: 0, purchases: 0, revenue: 0 };
    row.spend += i.spend; row.impressions += i.impressions; row.clicks += i.clicks; row.purchases += i.purchases; row.revenue += i.revenue;
    repByPlatform.set(i.platform, row);
  }
  const totalSpend = insights.reduce((s, i) => s + i.spend, 0);
  const totalAttributed = [...storeByPlatform.values()].reduce((s, v) => s + v.revenue, 0);

  const platforms = ["meta", "google", "tiktok", "snap"];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl">Ad Performance</h1>
          <p className="text-sm text-gray-500">Platform-reported metrics vs first-party store orders — never blended</p>
        </div>
        <RangePicker
          cookieName="admin_range_ads"
          current={["today", "7d", "30d", "month"].includes(rangeKey) ? rangeKey : "7d"}
          options={[["today", "Today"], ["7d", "7 days"], ["30d", "30 days"], ["month", "This month"]]}
        />
      </div>

      {/* Headline cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Ad spend (platform-reported)", value: formatPKR(totalSpend), sub: "manual entries / API" },
          { label: "Attributed revenue (store)", value: formatPKR(totalAttributed), sub: "UTM-matched orders" },
          { label: "Unattributed revenue", value: formatPKR(unattributedRevenue), sub: "no campaign data" },
          { label: "ROAS (store-side)", value: totalSpend > 0 ? `${(totalAttributed / totalSpend).toFixed(2)}x` : "—", sub: "attributed ÷ spend" },
        ].map((c) => (
          <div key={c.label} className="bg-white border border-brand-border rounded-2xl p-4">
            <p className="font-display font-extrabold text-xl">{c.value}</p>
            <p className="text-[10px] font-bold text-gray-500">{c.label}</p>
            <p className="text-[9px] text-gray-400">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Per-platform comparison */}
      <div className="bg-white border border-brand-border rounded-3xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">By platform — reported vs confirmed</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[9px] font-extrabold uppercase text-gray-400 border-b border-brand-border">
                <th className="p-3">Platform</th>
                <th className="p-3" colSpan={4}>Platform-reported</th>
                <th className="p-3" colSpan={4}>Store-confirmed (first-party)</th>
              </tr>
              <tr className="text-left text-[9px] text-gray-400 border-b border-brand-border">
                <th className="p-3"></th>
                <th className="p-3">Spend</th><th className="p-3">Clicks</th><th className="p-3">CTR</th><th className="p-3">Purchases</th>
                <th className="p-3">Orders</th><th className="p-3">Revenue</th><th className="p-3">Cost/order</th><th className="p-3">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {platforms.map((p) => {
                const rep = repByPlatform.get(p);
                const st = storeByPlatform.get(p);
                const ctr = rep && rep.impressions > 0 ? `${((rep.clicks / rep.impressions) * 100).toFixed(2)}%` : "—";
                const cpp = rep && st && st.orders > 0 ? formatPKR(Math.round(rep.spend / st.orders)) : "—";
                const roas = rep && st && rep.spend > 0 ? `${(st.revenue / rep.spend).toFixed(2)}x` : "—";
                return (
                  <tr key={p}>
                    <td className="p-3 font-extrabold capitalize">{p}</td>
                    <td className="p-3">{rep ? formatPKR(rep.spend) : "—"}</td>
                    <td className="p-3">{rep?.clicks ?? "—"}</td>
                    <td className="p-3">{ctr}</td>
                    <td className="p-3">{rep?.purchases ?? "—"}</td>
                    <td className="p-3 font-bold">{st?.orders ?? 0}</td>
                    <td className="p-3 font-bold">{st ? formatPKR(st.revenue) : formatPKR(0)}</td>
                    <td className="p-3">{cpp}</td>
                    <td className="p-3 font-extrabold">{roas}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="p-4 text-[10px] text-gray-400 border-t border-brand-border">
          Platform-reported purchases often differ from store orders — attribution windows (7-day click / 1-day view by default), modeled conversions and cross-device matching inflate platform numbers. Store-confirmed counts only orders with matching UTM/click attribution. Spend requires manual entry or API connection below.
        </p>
      </div>

      {/* Entry form + recent rows */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-brand-border rounded-3xl overflow-hidden">
          <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Reported metrics ({insights.length})</h2>
          <div className="divide-y divide-brand-border max-h-80 overflow-y-auto">
            {insights.map((i) => (
              <div key={i.id} className="flex items-center justify-between p-4 text-xs">
                <div>
                  <p className="font-extrabold capitalize">{i.platform}{i.campaign ? ` — ${i.campaign}` : ""}{i.adset ? ` / ${i.adset}` : ""}</p>
                  <p className="text-[10px] text-gray-500">{i.date.toLocaleDateString("en-PK")} · {i.impressions} imp · {i.clicks} clicks · {i.purchases} purch · {formatPKR(i.revenue)} rev · via {i.source}</p>
                </div>
                <p className="font-extrabold">{formatPKR(i.spend)}</p>
              </div>
            ))}
            {insights.length === 0 && <p className="p-5 text-sm text-gray-400">No reported metrics yet — add entries on the right, or connect platform APIs for automatic spend sync.</p>}
          </div>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-display font-extrabold text-sm mb-4">Add reported metrics</h2>
          <AdInsightForm />
        </div>
      </div>
    </div>
  );
}
