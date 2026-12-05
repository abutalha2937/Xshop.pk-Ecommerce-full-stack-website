"use client";

import { useActionState } from "react";
import { saveCouponAction } from "@/features/admin/crud";

export default function CouponForm() {
  const [state, action, pending] = useActionState(saveCouponAction, null);
  const input = "px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  return (
    <form action={action} className="bg-white border border-brand-border rounded-3xl p-5 flex flex-wrap items-end gap-3">
      <div><label className="block text-[10px] font-bold mb-1">Code *</label><input name="code" required placeholder="SUMMER20" className={input} /></div>
      <div><label className="block text-[10px] font-bold mb-1">Type</label>
        <select name="type" className={input}><option value="percent">%</option><option value="fixed">PKR</option><option value="free_shipping">Free ship</option></select>
      </div>
      <div><label className="block text-[10px] font-bold mb-1">Value (0 for free ship)</label><input name="value" type="number" min="0" required className={`${input} w-28`} /></div>
      <div><label className="block text-[10px] font-bold mb-1">Min Order</label><input name="minOrder" type="number" min="0" defaultValue={0} className={`${input} w-28`} /></div>
      <div><label className="block text-[10px] font-bold mb-1">Max Discount</label><input name="maxDiscount" type="number" min="0" className={`${input} w-28`} /></div>
      <div><label className="block text-[10px] font-bold mb-1">Usage Limit</label><input name="usageLimit" type="number" min="1" className={`${input} w-24`} /></div>
      <label className="flex items-center gap-2 text-xs font-bold pb-2"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
      <button disabled={pending} className="px-5 py-2.5 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl disabled:opacity-60">{pending ? "…" : "Add Coupon"}</button>
      {state && !state.ok && <p className="w-full text-xs font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}
