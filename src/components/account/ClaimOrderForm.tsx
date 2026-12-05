"use client";

import { useActionState } from "react";
import { claimOrderAction } from "@/features/account/actions";

export default function ClaimOrderForm() {
  const [state, action, pending] = useActionState(claimOrderAction, null);

  return (
    <form action={action} className="flex gap-2">
      <input name="orderNumber" required placeholder="e.g. XSP-12345" className="flex-1 px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm uppercase" />
      <button disabled={pending} className="px-5 py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition disabled:opacity-60">
        {pending ? "…" : "Claim"}
      </button>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red self-center">{state.error}</p>}
      {state?.ok && <p className="text-xs font-bold text-emerald-600 self-center">Order linked to your account!</p>}
    </form>
  );
}
