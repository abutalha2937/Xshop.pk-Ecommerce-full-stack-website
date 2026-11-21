"use client";

import { useActionState } from "react";
import { saveSettingsAction } from "@/features/admin/crud";

const FIELDS = [
  { key: "storeName", label: "Store Name", type: "text" },
  { key: "storeTagline", label: "Tagline", type: "text" },
  { key: "currency", label: "Currency Code", type: "text" },
  { key: "freeShippingThreshold", label: "Free Shipping Threshold (PKR)", type: "number" },
  { key: "defaultShippingFee", label: "Default Shipping Fee (PKR)", type: "number" },
  { key: "whatsappNumber", label: "WhatsApp Number (with country code)", type: "text" },
  { key: "whatsappMessage", label: "WhatsApp Default Message", type: "text" },
  { key: "supportEmail", label: "Support Email", type: "text" },
  { key: "supportPhone", label: "Support Phone", type: "text" },
  { key: "address", label: "Store Address", type: "text" },
  { key: "announcementText", label: "Announcement Bar Text", type: "text" },
];

export default function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const label = "block text-xs font-bold mb-1";
  return (
    <form action={action} className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className={label}>{f.label}</label>
            <input name={f.key} type={f.type} defaultValue={settings[f.key] ?? ""} className={input} />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label className={label}>Cash on Delivery</label>
          <select name="codEnabled" defaultValue={settings.codEnabled ?? "true"} className={input}>
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </div>
      </div>
      {state?.ok && <p className="text-sm font-bold text-emerald-600">Settings saved</p>}
      <button disabled={pending} className="px-8 py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl disabled:opacity-60">
        {pending ? "Saving…" : "Save Settings"}
      </button>
    </form>
  );
}
