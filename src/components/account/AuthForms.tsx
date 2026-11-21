"use client";

import { useActionState } from "react";
import { loginAction, registerAction } from "@/features/auth/actions";

export default function AuthForms() {
  const [loginState, loginAction2, loginPending] = useActionState(loginAction, null);
  const [regState, regAction, regPending] = useActionState(registerAction, null);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <form action={loginAction2} className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold text-lg">Sign In</h2>
        <input name="email" type="email" required placeholder="Email" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <input name="password" type="password" required placeholder="Password" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        {loginState && !loginState.ok && <p className="text-xs font-bold text-brand-red">{loginState.error}</p>}
        <button disabled={loginPending} className="w-full py-3 bg-brand-graphite text-white text-xs font-extrabold rounded-xl disabled:opacity-60">
          {loginPending ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <form action={regAction} className="bg-white border border-brand-border rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-extrabold text-lg">Create Account</h2>
        <input name="name" required placeholder="Full Name" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <input name="phone" required type="tel" placeholder="03XX-XXXXXXX" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <input name="email" type="email" placeholder="Email (optional)" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        <input name="password" type="password" required minLength={8} placeholder="Password (min 8 chars)" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
        {regState && !regState.ok && <p className="text-xs font-bold text-brand-red">{regState.error}</p>}
        <button disabled={regPending} className="w-full py-3 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-60">
          {regPending ? "Creating…" : "Create Account"}
        </button>
      </form>
    </div>
  );
}
