"use client";

import { useActionState } from "react";
import { adminLoginAction } from "@/features/admin/auth";
import { Mail, Lock, ShieldCheck, LoaderCircle, LogIn } from "lucide-react";

export default function AdminLoginForm({ logo, storeName = "XSHOP.PK" }: { logo?: string; storeName?: string }) {
  const [state, action, pending] = useActionState(adminLoginAction, null);
  const needsCode = !!(state && !state.ok && "needsCode" in state && state.needsCode);

  const inputCls =
    "w-full pl-11 pr-4 py-3 bg-brand-surface/80 border border-brand-border rounded-xl text-sm font-medium placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition";

  return (
    <form action={action} className="w-full max-w-sm animate-login-card">
      <div className="bg-white/95 backdrop-blur-xl border border-white/40 rounded-[1.75rem] shadow-[0_24px_80px_-20px_rgba(0,0,0,0.55)] p-8 space-y-5">
        {/* Logo */}
        <div className="text-center">
          <div className="relative inline-block overflow-visible animate-logo-pop">
            <div className="absolute inset-0 -m-3 bg-brand-red/10 blur-2xl rounded-full" />
            <div className="logo-shine relative overflow-hidden rounded-2xl">
              {logo ? (
                <img src={logo} alt={storeName} className="relative h-16 w-auto max-w-[220px] object-contain mx-auto" />
              ) : (
                <div className="relative w-14 h-14 rounded-2xl bg-brand-graphite mx-auto flex items-center justify-center">
                  <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18"/></svg>
                </div>
              )}
            </div>
          </div>
          <h1 className="font-display font-extrabold text-xl mt-4 tracking-tight">{storeName} <span className="text-brand-red">Admin</span></h1>
          <p className="text-[11px] text-gray-500 mt-1 font-semibold uppercase tracking-[0.18em]">Merchant dashboard sign in</p>
        </div>

        {/* Email */}
        <div className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input name="email" type="email" required placeholder="admin@xshop.pk" autoComplete="email" className={inputCls} />
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input name="password" type="password" required placeholder="Password" autoComplete="current-password" className={inputCls} />
          </div>

          {/* 2FA — appears only after the server confirms the account needs it */}
          {needsCode && (
            <div className="animate-fadeup space-y-2 bg-brand-red/[0.06] border border-brand-red/20 rounded-xl p-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-red" />
                <p className="text-[11px] font-extrabold text-brand-red uppercase tracking-wide">Two-factor enabled</p>
              </div>
              <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
                placeholder="••••••"
                className="w-full px-4 py-3 bg-white border border-brand-red/30 rounded-xl text-base font-extrabold tracking-[0.5em] text-center focus:outline-none focus:ring-2 focus:ring-brand-red/30" />
              <p className="text-[10px] text-gray-500">Enter the 6-digit code from your authenticator app</p>
            </div>
          )}

          {state && !state.ok && state.error && (
            <p className="animate-fadeup text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">{state.error}</p>
          )}
        </div>

        <button disabled={pending}
          className="group w-full py-3.5 bg-brand-graphite hover:bg-brand-red text-white text-sm font-extrabold rounded-xl transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-black/10">
          {pending ? (
            <><LoaderCircle className="w-4 h-4 animate-spin" /> Signing in…</>
          ) : (
            <>Sign In <LogIn className="w-4 h-4 transition-transform group-hover:translate-x-1" /></>
          )}
        </button>

        <div className="flex items-center justify-center gap-1.5 pt-1">
          <ShieldCheck className="w-3 h-3 text-gray-300" />
          <p className="text-[10px] text-gray-400 font-medium">Authorized staff only — all attempts are logged</p>
        </div>
      </div>
    </form>
  );
}
