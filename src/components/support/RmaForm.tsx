"use client";

import { useActionState } from "react";
import { submitRmaAction } from "@/features/support/actions";

export default function RmaForm() {
  const [state, action, pending] = useActionState(submitRmaAction, null);

  if (state?.ok) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center max-w-xl mx-auto">
        <p className="font-extrabold text-emerald-700 text-lg">RMA request submitted!</p>
        <p className="text-sm text-emerald-600 mt-1">Your RMA ID: <strong>{state.rmaNumber}</strong> — our team will contact you to arrange pickup.</p>
      </div>
    );
  }

  return (
    <form action={action} className="bg-white border border-brand-border rounded-3xl p-6 sm:p-8 space-y-4 max-w-xl mx-auto">
      <h3 className="font-display font-extrabold text-lg">7-Day Warranty / RMA Claim</h3>
      <div>
        <label className="block text-xs font-bold mb-1">Order Number (if available)</label>
        <input name="orderNumber" placeholder="XSP-12345" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm font-bold uppercase" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">Your Name *</label>
          <input name="name" required className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">WhatsApp / Mobile *</label>
          <input name="phone" required type="tel" placeholder="03XX-XXXXXXX" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Product</label>
        <input name="product" placeholder="e.g. XSHOP Elite Buds Pro 3" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Issue / Reason *</label>
        <textarea name="reason" required rows={3} placeholder="Describe the problem..." className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="px-6 py-3.5 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60">
        {pending ? "Submitting…" : "Submit RMA Request"}
      </button>
    </form>
  );
}
