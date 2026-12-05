"use client";

import { useActionState } from "react";
import { saveIntegrationsAction } from "@/features/admin/crud";

const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm font-mono";
const label = "block text-xs font-bold mb-1";

function Status({ configured }: { configured: boolean }) {
  return (
    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${configured ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
      {configured ? "Connected" : "Not set"}
    </span>
  );
}

export default function IntegrationsForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveIntegrationsAction, null);

  return (
    <form action={action} className="space-y-6">
      {/* Advertising pixels */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Advertising Pixels</h2>
          <p className="text-xs text-gray-500">Tracks PageView, ViewContent, AddToCart, InitiateCheckout and Purchase automatically once connected.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Meta (Facebook) Pixel ID <Status configured={!!settings.metaPixelId?.trim()} /></label>
            <input name="metaPixelId" defaultValue={settings.metaPixelId ?? ""} placeholder="e.g. 1234567890123456" className={input} />
            <p className="text-[11px] text-gray-400 mt-1">Meta Events Manager → Data Sources → Pixel ID</p>
          </div>
          <div>
            <label className={label}>Meta Conversions API Token <Status configured={!!settings.metaCapiToken?.trim()} /></label>
            <input name="metaCapiToken" type="password" defaultValue={settings.metaCapiToken ?? ""} placeholder="EAA..." className={input} autoComplete="new-password" />
            <p className="text-[11px] text-gray-400 mt-1">Server-side events — Events Manager → Settings → Conversions API token</p>
          </div>
          <div>
            <label className={label}>TikTok Pixel ID <Status configured={!!settings.tiktokPixelId?.trim()} /></label>
            <input name="tiktokPixelId" defaultValue={settings.tiktokPixelId ?? ""} placeholder="e.g. C4A5B6C7D8E9F0G1H2I3" className={input} />
            <p className="text-[11px] text-gray-400 mt-1">TikTok Events Manager → Web Events → Pixel code</p>
          </div>
          <div>
            <label className={label}>Product Feed URL</label>
            <p className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-xs font-mono text-gray-600 break-all">/feed/products.xml</p>
            <p className="text-[11px] text-gray-400 mt-1">Google Merchant Center + Meta/TikTok catalogue — paste this URL there</p>
          </div>
        </div>
      </section>

      {/* Analytics */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Analytics</h2>
          <p className="text-xs text-gray-500">Sends view_item, add_to_cart, begin_checkout and purchase ecommerce events.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Google Analytics 4 Measurement ID <Status configured={!!settings.ga4MeasurementId?.trim()} /></label>
            <input name="ga4MeasurementId" defaultValue={settings.ga4MeasurementId ?? ""} placeholder="G-XXXXXXXXXX" className={input} />
            <p className="text-[11px] text-gray-400 mt-1">GA4 → Admin → Data Streams → Measurement ID</p>
          </div>
          <div>
            <label className={label}>Google Tag Manager ID <Status configured={!!settings.gtmId?.trim()} /></label>
            <input name="gtmId" defaultValue={settings.gtmId ?? ""} placeholder="GTM-XXXXXXX" className={input} />
            <p className="text-[11px] text-gray-400 mt-1">Optional — use instead of GA4 if you manage tags via GTM</p>
          </div>
        </div>
      </section>

      {/* Search console verification */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Site Verification</h2>
          <p className="text-xs text-gray-500">Paste only the token value — rendered as a meta tag on every page.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Google Search Console <Status configured={!!settings.googleSiteVerification?.trim()} /></label>
            <input name="googleSiteVerification" defaultValue={settings.googleSiteVerification ?? ""} placeholder="google-site-verification token" className={input} />
          </div>
          <div>
            <label className={label}>Bing Webmaster <Status configured={!!settings.bingSiteVerification?.trim()} /></label>
            <input name="bingSiteVerification" defaultValue={settings.bingSiteVerification ?? ""} placeholder="msvalidate.01 token" className={input} />
          </div>
        </div>
      </section>

      {/* Custom scripts */}
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Additional Tracking Scripts</h2>
          <p className="text-xs text-gray-500">Paste any other provider&apos;s snippet (Snapchat pixel, Hotjar, live chat…). Injected on every storefront page. Admin only — scripts run verbatim.</p>
        </div>
        <textarea name="customHeadHtml" rows={5} defaultValue={settings.customHeadHtml ?? ""} placeholder="<script>...</script>" className={`${input} text-xs`} />
      </section>

      {state?.ok && <p className="text-sm font-bold text-emerald-600">Integrations saved — changes are live on the storefront.</p>}
      <button disabled={pending} className="px-8 py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl disabled:opacity-60">
        {pending ? "Saving…" : "Save Integrations"}
      </button>
    </form>
  );
}
