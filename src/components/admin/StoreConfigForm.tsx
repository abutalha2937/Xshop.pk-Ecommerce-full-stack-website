"use client";

import { useActionState, useRef, useState } from "react";
import { saveSettingsAction } from "@/features/admin/crud";
import { processBrandingImageAction, type BrandingTool } from "@/features/admin/media";

const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
const label = "block text-xs font-bold mb-1";

const BRANDING_TOOLS: { tool: BrandingTool; label: string; title: string }[] = [
  { tool: "bg", label: "Remove BG", title: "Cut out the background so the image sits cleanly on the header / glass nav" },
  { tool: "enhance", label: "Enhance", title: "Upscale + sharpen a small or blurry logo" },
  { tool: "trim", label: "Trim Edges", title: "Crop away blank padding so the logo displays larger" },
];

// Uploads via /api/admin/upload, stores the returned /uploads/... URL in a
// hidden field. Shows a live preview. `tools` enables the AI image tools row.
function ImageField({ name, label: l, value, hint, tools }: { name: string; label: string; value?: string; hint?: string; tools?: boolean }) {
  const [url, setUrl] = useState(value ?? "");
  const [busy, setBusy] = useState(false);
  const [toolBusy, setToolBusy] = useState<BrandingTool | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true); setError(""); setNotice("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const j = await res.json();
      if (j.ok) setUrl(j.url); else setError(j.error ?? "Upload failed");
    } catch { setError("Upload failed"); }
    setBusy(false);
  }

  async function runTool(tool: BrandingTool) {
    setToolBusy(tool); setError(""); setNotice("");
    try {
      const j = await processBrandingImageAction(url, tool);
      if (j.ok) {
        setUrl(j.url);
        setNotice(tool === "bg" ? "Background removed — remember to Save." : "Image updated — remember to Save.");
      } else setError(j.error ?? "Processing failed");
    } catch { setError("Processing failed"); }
    setToolBusy(null);
  }

  return (
    <div>
      <label className={label}>{l}</label>
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-xl bg-brand-surface border border-brand-border flex items-center justify-center overflow-hidden shrink-0 bg-[repeating-conic-gradient(#f4f4f5_0%_25%,transparent_0%_50%)] bg-[size:12px_12px]">
          {url ? <img src={url} alt="" className="max-w-full max-h-full object-contain" /> : <span className="text-[9px] text-gray-400 font-bold bg-brand-surface px-1 rounded">none</span>}
        </div>
        <div className="flex-1 space-y-1.5">
          <input type="file" accept="image/png,image/jpeg,image/webp" ref={fileRef} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
          <div>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy || !!toolBusy} className="px-3.5 py-2 bg-brand-graphite text-white text-[11px] font-extrabold rounded-xl disabled:opacity-50">
              {busy ? "Uploading…" : url ? "Replace" : "Upload"}
            </button>
            {url && <button type="button" onClick={() => setUrl("")} className="ml-2 text-[10px] font-bold text-red-500">Remove</button>}
          </div>
          {tools && url && (
            <div className="flex flex-wrap gap-1.5">
              {BRANDING_TOOLS.map((t) => (
                <button
                  key={t.tool}
                  type="button"
                  title={t.title}
                  onClick={() => void runTool(t.tool)}
                  disabled={!!toolBusy || busy}
                  className="px-2.5 py-1.5 bg-brand-surface border border-brand-border rounded-lg text-[10px] font-extrabold text-brand-graphite hover:border-brand-graphite hover:bg-white disabled:opacity-50 transition"
                >
                  {toolBusy === t.tool ? "Working…" : t.label}
                </button>
              ))}
            </div>
          )}
          {hint && <p className="text-[10px] text-gray-400">{hint}</p>}
          {notice && <p className="text-[10px] font-bold text-emerald-600">{notice}</p>}
          {error && <p className="text-[10px] font-bold text-red-600">{error}</p>}
        </div>
      </div>
      <input type="hidden" name={name} value={url} />
    </div>
  );
}

const TOGGLES = [
  { key: "taxEnabled", label: "Charge Tax at Checkout" },
  { key: "guestCheckout", label: "Guest Checkout (no account required)" },
  { key: "notesAtCheckout", label: "Order Notes Field at Checkout" },
];

const CONFIG_FIELDS = [
  { key: "storeDescription", label: "Store Description (SEO default)", type: "text", placeholder: "Pakistan's smart tech & gear store" },
  { key: "storeDomain", label: "Primary Domain", type: "text", placeholder: "xshop.pk" },
  { key: "customDomains", label: "Additional Domains (comma-separated)", type: "text", placeholder: "www.xshop.pk, shop.xshop.pk" },
  { key: "orderPrefix", label: "Order Number Prefix", type: "text", placeholder: "XS-" },
  { key: "taxLabel", label: "Tax Label (shown at checkout)", type: "text", placeholder: "GST" },
  { key: "taxRate", label: "Tax Rate % (0 = disabled)", type: "number", placeholder: "0" },
];

const NOTIFICATION_FIELDS = [
  { key: "whatsappApiUrl", label: "WhatsApp API URL" },
  { key: "whatsappApiToken", label: "WhatsApp API Token" },
  { key: "smsProviderUrl", label: "SMS Provider API URL" },
  { key: "smsApiKey", label: "SMS API Key" },
  { key: "smtpUrl", label: "SMTP / Email Provider URL" },
  { key: "emailFrom", label: "Email From Address" },
];

export default function StoreConfigForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  return (
    <form action={action} className="space-y-6">
      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Store Branding</h2>
          <p className="text-xs text-gray-500">Logo replaces the X-mark in the site header; favicon shows in browser tabs.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ImageField name="storeLogo" label="Store Logo" value={settings.storeLogo} tools hint="PNG/WebP, square or wide — transparent background looks best on the glass nav" />
          <ImageField name="storeFavicon" label="Favicon" value={settings.storeFavicon} tools hint="Square PNG/WebP, 32–64px ideal" />
        </div>
      </section>

      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Store Configuration</h2>
          <p className="text-xs text-gray-500">Domains, order numbering, tax and checkout behaviour — rarely changed.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CONFIG_FIELDS.map((f) => (
            <div key={f.key}>
              <label className={label}>{f.label}</label>
              <input name={f.key} type={f.type} defaultValue={settings[f.key] ?? ""} placeholder={f.placeholder} className={input} />
            </div>
          ))}
          {TOGGLES.map((t) => (
            <div key={t.key}>
              <label className={label}>{t.label}</label>
              <select name={t.key} defaultValue={settings[t.key] ?? "true"} className={input}>
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-extrabold">Notification Providers</h2>
          <p className="text-xs text-gray-500">Leave blank until credentials are ready — unsent notifications are logged, never lost.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {NOTIFICATION_FIELDS.map((f) => (
            <div key={f.key}>
              <label className={label}>{f.label}</label>
              <input name={f.key} type="password" defaultValue={settings[f.key] ?? ""} className={input} autoComplete="new-password" />
            </div>
          ))}
        </div>
      </section>

      {state && !state.ok && <p className="text-sm font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-sm font-bold text-emerald-600">Saved</p>}
      <button disabled={pending} className="px-8 py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl disabled:opacity-60">
        {pending ? "Saving…" : "Save Configuration"}
      </button>
    </form>
  );
}
