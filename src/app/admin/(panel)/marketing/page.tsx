import { prisma } from "@/lib/db";
import { requireAdmin } from "@/features/admin/auth";
import MarketingForm, { TestButton } from "@/components/admin/MarketingForm";

export const metadata = { title: "Marketing" };

type Fwd = Record<string, string>;

function fwdOf(e: { forwarded: unknown }): Fwd {
  return (e.forwarded as Fwd) ?? {};
}

export default async function AdminMarketingPage() {
  await requireAdmin("integrations");
  const [settings, recentEvents, productStats] = await Promise.all([
    prisma.storeSetting.findMany(),
    prisma.marketingEvent.findMany({ orderBy: { createdAt: "desc" }, take: 300 }),
    prisma.product.findMany({ where: { status: "published" }, select: { id: true, title: true, price: true, stock: true, images: { take: 1, select: { url: true } } } }),
  ]);
  const SECRET_KEYS = new Set(["metaCapiToken", "tiktokAccessToken", "snapAccessToken", "ga4ApiSecret"]);
  const s = Object.fromEntries(settings.map((r) => [r.key, SECRET_KEYS.has(r.key) ? (r.value ? "set" : "") : r.value]));

  // Platform status — configured keys + last forward outcome + error count
  const platforms = [
    { key: "meta", name: "Meta (FB/IG)", configured: !!(s.metaPixelId && s.metaCapiToken), pixelConfigured: !!s.metaPixelId, missing: [!s.metaPixelId && "Pixel ID", !s.metaCapiToken && "CAPI token"].filter(Boolean) },
    { key: "tiktok", name: "TikTok", configured: !!(s.tiktokPixelId && s.tiktokAccessToken), pixelConfigured: !!s.tiktokPixelId, missing: [!s.tiktokPixelId && "Pixel ID", !s.tiktokAccessToken && "Events API token"].filter(Boolean) },
    { key: "snap", name: "Snapchat", configured: !!(s.snapPixelId && s.snapAccessToken), pixelConfigured: !!s.snapPixelId, missing: [!s.snapPixelId && "Pixel ID", !s.snapAccessToken && "CAPI token"].filter(Boolean) },
    { key: "ga4", name: "GA4 (server)", configured: !!(s.ga4MeasurementId && s.ga4ApiSecret), pixelConfigured: !!s.ga4MeasurementId, missing: [!s.ga4MeasurementId && "Measurement ID", !s.ga4ApiSecret && "API secret"].filter(Boolean) },
    { key: "google", name: "Google Ads", configured: !!s.googleAdsConversionId, pixelConfigured: !!s.googleAdsConversionId, missing: [!s.googleAdsConversionId && "Conversion ID"].filter(Boolean) },
    { key: "gtm", name: "GTM", configured: !!s.gtmId, pixelConfigured: !!s.gtmId, missing: [!s.gtmId && "Container ID"].filter(Boolean) },
  ];

  const lastOk: Record<string, Date | null> = {};
  const errCount: Record<string, number> = {};
  for (const e of recentEvents) {
    const f = fwdOf(e);
    for (const [k, v] of Object.entries(f)) {
      if (v === "ok") { if (!lastOk[k]) lastOk[k] = e.createdAt; }
      else errCount[k] = (errCount[k] ?? 0) + 1;
    }
  }

  // Feed health — products missing required Merchant Center fields
  const feedIssues = productStats.filter((p) => !p.images[0]?.url || !p.price);
  const feedUrl = "/feed/products.xml";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl">Marketing &amp; Integrations</h1>
        <p className="text-sm text-gray-500">Platform connections, server-side event delivery, product feed health</p>
      </div>

      {/* Platform status cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {platforms.map((p) => (
          <div key={p.key} className="bg-white border border-brand-border rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-sm">{p.name}</p>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${p.configured ? "bg-emerald-100 text-emerald-700" : p.pixelConfigured ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-500"}`}>
                {p.configured ? "Connected" : p.pixelConfigured ? "Pixel only" : "Not configured"}
              </span>
            </div>
            {p.missing.length > 0 && <p className="text-[10px] text-amber-600 font-bold">Missing: {p.missing.join(", ")}</p>}
            <div className="flex items-center justify-between text-[10px] text-gray-500">
              <span>Last ok: {lastOk[p.key] ? lastOk[p.key]!.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" }) : "—"}</span>
              <span className={errCount[p.key] ? "text-red-600 font-bold" : ""}>{errCount[p.key] ? `${errCount[p.key]} errors` : "0 errors"}</span>
            </div>
            <TestButton platform={p.key} />
          </div>
        ))}
      </div>

      {/* Merchant feed status */}
      <div className="bg-white border border-brand-border rounded-2xl p-5 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-sm">Google Merchant Center Feed</h2>
          <a href={feedUrl} target="_blank" className="text-[10px] font-extrabold text-brand-red">Open feed →</a>
        </div>
        <p className="text-xs text-gray-500">{feedUrl} — {productStats.length} published products included. Updates automatically; submit once in Merchant Center.</p>
        {feedIssues.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-[11px] font-extrabold text-amber-700">{feedIssues.length} products will be rejected (missing image or price):</p>
            <ul className="text-[10px] text-amber-600 mt-1 space-y-0.5">
              {feedIssues.slice(0, 8).map((p) => <li key={p.id}>• {p.title} — {!p.images[0]?.url ? "no image" : ""}{!p.images[0]?.url && !p.price ? " + " : ""}{!p.price ? "no price" : ""}</li>)}
              {feedIssues.length > 8 && <li>… and {feedIssues.length - 8} more</li>}
            </ul>
          </div>
        )}
        {feedIssues.length === 0 && <p className="text-[11px] font-bold text-emerald-600">All published products are feed-ready.</p>}
      </div>

      {/* Event delivery log */}
      <div className="bg-white border border-brand-border rounded-2xl overflow-hidden">
        <h2 className="font-display font-extrabold text-sm p-5 border-b border-brand-border">Event Delivery Log (last {recentEvents.length})</h2>
        <div className="divide-y divide-brand-border max-h-96 overflow-y-auto">
          {recentEvents.map((e) => {
            const f = fwdOf(e);
            return (
              <div key={e.id} className="flex items-center justify-between px-5 py-2.5 text-[11px]">
                <div className="flex items-center gap-3">
                  <span className="font-extrabold w-28 truncate">{e.event}{e.isTest ? " (test)" : ""}</span>
                  <span className="text-gray-400">{e.page ?? e.landingPage ?? ""}</span>
                </div>
                <div className="flex items-center gap-2">
                  {Object.entries(f).map(([k, v]) => (
                    <span key={k} title={v} className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${v === "ok" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>{k}</span>
                  ))}
                  {e.consent === "denied" && <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-gray-100 text-gray-500" title="Consent denied — not forwarded">consent</span>}
                  <span className="text-gray-400 text-[10px]">{e.createdAt.toLocaleString("en-PK", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
              </div>
            );
          })}
          {recentEvents.length === 0 && <p className="p-5 text-sm text-gray-400">No events yet</p>}
        </div>
      </div>

      <MarketingForm settings={s} />
    </div>
  );
}
