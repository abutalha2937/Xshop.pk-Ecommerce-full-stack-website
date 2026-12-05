"use client";

import { useActionState, useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { saveMarketingSettingsAction, sendTestEventAction, purgeAnalyticsAction } from "@/features/admin/marketing";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

function Field({ name, label: l, value, placeholder, secret }: { name: string; label: string; value?: string; placeholder?: string; secret?: boolean }) {
  return (
    <div>
      <label className={label}>{l}{secret && value ? " (set — enter new to replace)" : ""}</label>
      <input name={name} defaultValue={secret ? "" : value} placeholder={secret ? (value ? "••••••••" : placeholder) : placeholder} className={input} autoComplete="off" />
    </div>
  );
}

export function TestButton({ platform, disabled }: { platform: string; disabled?: boolean }) {
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => start(async () => setResult(await sendTestEventAction(platform)))}
        disabled={pending || disabled}
        className="px-2.5 py-1 bg-brand-ink text-white text-[10px] font-extrabold rounded-lg disabled:opacity-40"
      >
        {pending ? "Testing…" : "Test"}
      </button>
      {result && <span className={`text-[9px] font-bold ${result.ok ? "text-emerald-600" : "text-red-600"}`}>{result.ok ? "delivered" : result.error}</span>}
    </span>
  );
}

export function PurgeButton() {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => { if (confirm("Delete visitor/analytics data older than the retention window?")) start(async () => { await purgeAnalyticsAction(); }); }}
      disabled={pending}
      className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 text-[11px] font-extrabold rounded-xl disabled:opacity-50"
    >
      {pending ? "Purging…" : "Purge old data"}
    </button>
  );
}

function Section({ title, configured, children }: { title: string; configured: boolean; children: React.ReactNode }) {
  return (
    <details className="group bg-white border border-brand-border rounded-2xl">
      <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <div className="flex items-center gap-3">
          <h3 className="font-display font-extrabold text-sm">{title}</h3>
          <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-lg ${configured ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
            {configured ? "Configured" : "Not configured"}
          </span>
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5 space-y-3">{children}</div>
    </details>
  );
}

export default function MarketingForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveMarketingSettingsAction, null);

  return (
    <form action={action} className="space-y-4">
      <Section title="Meta (Facebook & Instagram)" configured={!!(settings.metaPixelId || settings.metaCapiToken)}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field name="metaPixelId" label="Pixel ID" value={settings.metaPixelId} placeholder="1234567890" />
          <Field name="metaCapiToken" label="CAPI Access Token" value={settings.metaCapiToken} secret placeholder="EAA…" />
          <Field name="metaTestEventCode" label="Test Event Code" value={settings.metaTestEventCode} placeholder="TEST12345" />
        </div>
      </Section>

      <Section title="TikTok" configured={!!(settings.tiktokPixelId || settings.tiktokAccessToken)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field name="tiktokPixelId" label="Pixel ID" value={settings.tiktokPixelId} placeholder="C4A…" />
          <Field name="tiktokAccessToken" label="Events API Access Token" value={settings.tiktokAccessToken} secret />
        </div>
      </Section>

      <Section title="Snapchat" configured={!!(settings.snapPixelId || settings.snapAccessToken)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field name="snapPixelId" label="Pixel ID" value={settings.snapPixelId} />
          <Field name="snapAccessToken" label="Conversions API Token" value={settings.snapAccessToken} secret />
        </div>
      </Section>

      <Section title="Google" configured={!!(settings.ga4MeasurementId || settings.ga4ApiSecret || settings.gtmId || settings.googleAdsConversionId)}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field name="ga4MeasurementId" label="GA4 Measurement ID" value={settings.ga4MeasurementId} placeholder="G-XXXXXXX" />
          <Field name="ga4ApiSecret" label="GA4 API Secret (MP)" value={settings.ga4ApiSecret} secret />
          <Field name="gtmId" label="GTM Container ID" value={settings.gtmId} placeholder="GTM-XXXX" />
          <Field name="googleAdsConversionId" label="Ads Conversion ID" value={settings.googleAdsConversionId} placeholder="AW-XXXX" />
          <Field name="googleAdsLabel" label="Ads Conversion Label" value={settings.googleAdsLabel} />
        </div>
      </Section>

      <Section title="Verification & Custom" configured={!!(settings.googleSiteVerification || settings.bingSiteVerification || settings.customHeadHtml)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field name="googleSiteVerification" label="Google Verification" value={settings.googleSiteVerification} />
          <Field name="bingSiteVerification" label="Bing Verification" value={settings.bingSiteVerification} />
        </div>
        <div>
          <label className={label}>Custom head HTML</label>
          <textarea name="customHeadHtml" rows={3} defaultValue={settings.customHeadHtml} className={input} />
        </div>
      </Section>

      <section className="bg-white border border-brand-border rounded-2xl p-5 space-y-3">
        <h3 className="font-display font-extrabold text-sm">Privacy & Retention</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <Field name="analyticsRetentionDays" label="Analytics retention (days)" value={settings.analyticsRetentionDays ?? "180"} placeholder="180" />
          <PurgeButton />
        </div>
        <p className="text-[10px] text-gray-500">Consent banner is live on the storefront — marketing pixels and server-side forwarding are blocked for visitors who decline. First-party analytics still record.</p>
      </section>

      {state && !state.ok && <p className="text-xs font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-xs font-bold text-emerald-600">Saved</p>}
      <button disabled={pending} className="px-6 py-3 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Save Marketing Settings"}
      </button>
    </form>
  );
}
