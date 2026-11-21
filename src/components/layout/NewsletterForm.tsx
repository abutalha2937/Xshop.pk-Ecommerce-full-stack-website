"use client";

import { useActionState } from "react";
import { newsletterAction } from "@/features/support/actions";

export default function NewsletterForm() {
  const [state, action, pending] = useActionState(newsletterAction, null);
  return (
    <form action={action} className="flex gap-2 pt-2">
      <input type="email" name="email" required placeholder="VIP Drop Alerts Email..." className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-brand-red" />
      <button type="submit" disabled={pending} className="px-3.5 py-2 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold rounded-xl shrink-0 transition disabled:opacity-60">
        {state?.ok ? "Joined ✓" : "Join"}
      </button>
    </form>
  );
}
