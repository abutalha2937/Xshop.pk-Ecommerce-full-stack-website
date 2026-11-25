"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail, Lock, User, Phone, Eye, EyeOff } from "lucide-react";
import { loginAction, registerAction } from "@/features/auth/actions";

const field =
  "w-full pl-10 pr-3.5 py-3 bg-brand-surface border border-brand-border rounded-xl text-sm outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 transition";

export default function AuthForms() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPw, setShowPw] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loginState, loginAction2, loginPending] = useActionState(loginAction, null);
  const [regState, regAction, regPending] = useActionState(registerAction, null);

  return (
    <div className="min-h-dvh flex items-center justify-center py-12 px-4 bg-gradient-to-br from-brand-graphite via-[#3a1d24] to-brand-red relative overflow-hidden">
      {/* decorative shapes */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-32 -right-16 w-[28rem] h-[28rem] rounded-full bg-brand-red/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/4 w-40 h-40 rounded-full bg-white/5" />

      <Link href="/" className="absolute top-5 left-5 text-xs font-extrabold text-white/70 hover:text-white transition inline-flex items-center gap-1.5">
        ← XSHOP.PK
      </Link>
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-7 sm:p-9">
        <h1 className="font-display font-extrabold text-2xl text-center">
          {tab === "login" ? "Welcome Back" : "Create Account"}
        </h1>
        <p className="text-xs text-gray-500 text-center mt-1 mb-6">
          {tab === "login" ? "Sign in to view orders & wishlist" : "Join XSHOP for faster checkout"}
        </p>

        {/* tab switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-brand-surface border border-brand-border mb-7">
          <button
            type="button"
            onClick={() => setTab("login")}
            className={`py-2 rounded-full text-xs font-extrabold transition ${tab === "login" ? "bg-brand-graphite text-white shadow" : "text-gray-500 hover:text-brand-graphite"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab("register")}
            className={`py-2 rounded-full text-xs font-extrabold transition ${tab === "register" ? "bg-brand-graphite text-white shadow" : "text-gray-500 hover:text-brand-graphite"}`}
          >
            Create Account
          </button>
        </div>

        {tab === "login" ? (
          <form action={loginAction2} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="email" type="email" required placeholder="Email address" className={field} />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="password" type={showPw ? "text" : "password"} required placeholder="Password" className={field} />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-graphite" aria-label="Toggle password">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-bold text-brand-red cursor-pointer hover:underline">Forgot password?</span>
            </div>
            {loginState && !loginState.ok && <p className="text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3 py-2">{loginState.error}</p>}
            <button disabled={loginPending} className="w-full py-3.5 bg-gradient-to-r from-brand-graphite to-brand-red text-white text-xs font-extrabold uppercase tracking-wider rounded-full shadow-lg shadow-brand-red/25 hover:opacity-95 transition disabled:opacity-60">
              {loginPending ? "Signing in…" : "Sign In"}
            </button>
          </form>
        ) : (
          <form action={regAction} className="space-y-4">
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="name" required placeholder="Full name" className={field} />
            </div>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="phone" required type="tel" placeholder="03XX-XXXXXXX" className={field} />
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="email" type="email" placeholder="Email (optional)" className={field} />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input name="password" type={showPw ? "text" : "password"} required minLength={8} placeholder="Password (min 8 chars)" className={field} />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-graphite" aria-label="Toggle password">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {regState && !regState.ok && <p className="text-xs font-bold text-brand-red bg-red-50 border border-red-200 rounded-xl px-3 py-2">{regState.error}</p>}
            <button disabled={regPending} className="w-full py-3.5 bg-gradient-to-r from-brand-red to-brand-graphite text-white text-xs font-extrabold uppercase tracking-wider rounded-full shadow-lg shadow-brand-red/25 hover:opacity-95 transition disabled:opacity-60">
              {regPending ? "Creating…" : "Create Account"}
            </button>
          </form>
        )}

        {/* social */}
        <div className="mt-7">
          <p className="text-[11px] text-gray-400 text-center font-bold">
            {tab === "login" ? "Or sign in using" : "Or sign up using"}
          </p>
          <div className="flex items-center justify-center gap-3 mt-3">
            <button type="button" onClick={() => setNotice("Facebook login is coming soon")} className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-extrabold text-sm hover:opacity-90 transition" aria-label="Sign in with Facebook">f</button>
            <button type="button" onClick={() => setNotice("X login is coming soon")} className="w-10 h-10 rounded-full bg-black text-white font-extrabold text-sm hover:opacity-90 transition" aria-label="Sign in with X">𝕏</button>
            <button type="button" onClick={() => setNotice("Google login is coming soon")} className="w-10 h-10 rounded-full bg-white border border-brand-border text-[#DB4437] font-extrabold text-sm hover:bg-gray-50 transition" aria-label="Sign in with Google">G</button>
          </div>
          {notice && <p className="text-[11px] text-gray-500 text-center mt-2.5">{notice}</p>}
        </div>

        <p className="text-center text-xs text-gray-500 mt-7">
          {tab === "login" ? "New to XSHOP? " : "Already have an account? "}
          <button type="button" onClick={() => setTab(tab === "login" ? "register" : "login")} className="font-extrabold text-brand-red hover:underline">
            {tab === "login" ? "Create account" : "Sign in"}
          </button>
        </p>
        <p className="text-center text-[11px] text-gray-400 mt-3">
          or <Link href="/shop" className="font-bold hover:text-brand-red underline underline-offset-2">keep shopping as a guest</Link>
        </p>
      </div>
    </div>
  );
}
