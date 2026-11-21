"use client";

import { useActionState } from "react";
import { submitContactAction } from "@/features/support/actions";

export default function ContactForm() {
  const [state, action, pending] = useActionState(submitContactAction, null);

  if (state?.ok) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center max-w-xl mx-auto">
        <p className="font-extrabold text-emerald-700 text-lg">Message sent!</p>
        <p className="text-sm text-emerald-600 mt-1">We&apos;ll get back to you during support hours.</p>
      </div>
    );
  }

  return (
    <form action={action} className="bg-white border border-brand-border rounded-3xl p-6 sm:p-8 space-y-4 max-w-xl mx-auto">
      <h3 className="font-display font-extrabold text-lg">Send us a Message</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">Name *</label>
          <input name="name" required className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Phone</label>
          <input name="phone" type="tel" placeholder="03XX-XXXXXXX" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Email</label>
        <input name="email" type="email" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Subject</label>
        <input name="subject" placeholder="Order issue / product question" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Message *</label>
        <textarea name="message" required rows={4} className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      </div>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="px-6 py-3.5 bg-brand-graphite hover:bg-brand-red text-white font-extrabold text-sm rounded-xl transition disabled:opacity-60">
        {pending ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
