"use client";

import { useActionState } from "react";
import { submitCorporateQuoteAction } from "@/features/support/actions";

export default function CorporateForm() {
  const [state, action, pending] = useActionState(submitCorporateQuoteAction, null);

  if (state?.ok) {
    return (
      <div className="lg:col-span-7 bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center">
        <p className="font-extrabold text-emerald-700 text-lg">Quote request received!</p>
        <p className="text-sm text-emerald-600 mt-1">Our B2B team will contact you on WhatsApp within working hours.</p>
      </div>
    );
  }

  return (
    <form action={action} className="lg:col-span-7 bg-white border border-brand-border rounded-3xl p-6 sm:p-8 space-y-4 shadow-card">
      <h3 className="font-display font-extrabold text-lg">Request Instant Corporate Quotation</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">Company / Organization *</label>
          <input name="company" required placeholder="e.g. Systems Limited" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Contact Person *</label>
          <input name="contact" required placeholder="Full Name" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">WhatsApp / Mobile *</label>
          <input name="phone" required type="tel" placeholder="0300-1234567" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Email</label>
          <input name="email" type="email" placeholder="procurement@company.pk" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">Estimated Quantity (Units) *</label>
          <input name="qty" required type="number" min="1" placeholder="25" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Products of Interest</label>
          <input name="interest" placeholder="e.g. 3-in-1 MagSafe Stands" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Message</label>
        <textarea name="message" rows={3} placeholder="Delivery cities, branding requirements..." className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="px-6 py-3.5 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60">
        {pending ? "Submitting…" : "Get Instant Quote"}
      </button>
    </form>
  );
}
