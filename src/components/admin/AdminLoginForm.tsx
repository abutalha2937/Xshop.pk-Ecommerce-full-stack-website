"use client";

import { useActionState } from "react";
import { adminLoginAction } from "@/features/admin/auth";

export default function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLoginAction, null);
  return (
    <form action={action} className="w-full max-w-sm bg-white border border-brand-border rounded-3xl p-8 space-y-4 shadow-card">
      <div className="text-center mb-2">
        <div className="w-12 h-12 rounded-2xl bg-brand-graphite mx-auto flex items-center justify-center mb-3">
          <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18"/></svg>
        </div>
        <h1 className="font-display font-extrabold text-xl">XSHOP.PK Admin</h1>
        <p className="text-xs text-gray-500 mt-1">Merchant dashboard sign in</p>
      </div>
      <input name="email" type="email" required placeholder="admin@xshop.pk" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      <input name="password" type="password" required placeholder="Password" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="w-full py-3.5 bg-brand-graphite hover:bg-brand-red text-white text-sm font-extrabold rounded-xl transition disabled:opacity-60">
        {pending ? "Signing in…" : "Sign In"}
      </button>
      <p className="text-[10px] text-center text-gray-400">Default: admin@xshop.pk / admin123 (change after first login)</p>
    </form>
  );
}
