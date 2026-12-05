"use client";

import { useActionState } from "react";
import { addAdInsightAction } from "@/features/admin/analytics";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

export default function AdInsightForm() {
  const [state, action, pending] = useActionState(addAdInsightAction, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>Platform</label>
          <select name="platform" className={input}>
            <option value="meta">Meta</option><option value="google">Google</option>
            <option value="tiktok">TikTok</option><option value="snap">Snapchat</option>
          </select>
        </div>
        <div>
          <label className={label}>Date</label>
          <input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className={input} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>Campaign</label><input name="campaign" className={input} /></div>
        <div><label className={label}>Ad set / group</label><input name="adset" className={input} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>Spend (PKR)</label><input name="spend" type="number" min={0} required className={input} /></div>
        <div><label className={label}>Impressions</label><input name="impressions" type="number" min={0} className={input} /></div>
        <div><label className={label}>Clicks</label><input name="clicks" type="number" min={0} className={input} /></div>
        <div><label className={label}>Purchases (platform)</label><input name="purchases" type="number" min={0} className={input} /></div>
      </div>
      <div><label className={label}>Revenue (platform-attributed, PKR)</label><input name="revenue" type="number" min={0} className={input} /></div>
      {state && !state.ok && <p className="text-[11px] font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-[11px] font-bold text-emerald-600">Added</p>}
      <button disabled={pending} className="w-full py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Adding…" : "Add metrics"}
      </button>
    </form>
  );
}
