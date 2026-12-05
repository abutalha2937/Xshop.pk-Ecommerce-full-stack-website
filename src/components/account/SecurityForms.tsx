"use client";

import { useActionState } from "react";
import { updateAccountDetailsAction, changePasswordAction, updatePreferencesAction, requestDeletionAction } from "@/features/account/actions";

const inputCls = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

export default function SecurityForms({
  kind, name, email, phone, dob,
  marketingEmail, marketingSms, marketingWhatsapp,
}: {
  kind: "profile" | "password" | "preferences" | "deletion";
  name: string; email: string; phone: string; dob: string;
  marketingEmail?: boolean; marketingSms?: boolean; marketingWhatsapp?: boolean;
}) {
  const fn =
    kind === "profile" ? updateAccountDetailsAction :
    kind === "password" ? changePasswordAction :
    kind === "preferences" ? updatePreferencesAction :
    requestDeletionAction;

  const [state, action, pending] = useActionState(fn, null);
  const done = state?.ok;

  if (kind === "profile") {
    return (
      <form action={action} className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-extrabold uppercase text-gray-500">Full Name *</label>
          <input name="name" required defaultValue={name} className={inputCls + " mt-1"} />
        </div>
        <div>
          <label className="text-[10px] font-extrabold uppercase text-gray-500">Email</label>
          <input name="email" type="email" defaultValue={email} className={inputCls + " mt-1"} />
        </div>
        <div>
          <label className="text-[10px] font-extrabold uppercase text-gray-500">Date of Birth</label>
          <input name="dob" type="date" defaultValue={dob} className={inputCls + " mt-1"} />
        </div>
        <div>
          <label className="text-[10px] font-extrabold uppercase text-gray-500">Phone (contact support to change)</label>
          <input value={phone} disabled className={inputCls + " mt-1 opacity-60"} />
        </div>
        {state && !state.ok && <p className="sm:col-span-2 text-xs font-bold text-brand-red">{state.error}</p>}
        {done && <p className="sm:col-span-2 text-xs font-bold text-emerald-600">Saved.</p>}
        <button disabled={pending} className="sm:col-span-2 py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition disabled:opacity-60">Save Details</button>
      </form>
    );
  }

  if (kind === "password") {
    return (
      <form action={action} className="grid sm:grid-cols-3 gap-3">
        <input name="current" type="password" required placeholder="Current password" className={inputCls} />
        <input name="next" type="password" required minLength={8} placeholder="New password (8+ chars)" className={inputCls} />
        <input name="confirm" type="password" required minLength={8} placeholder="Confirm new password" className={inputCls} />
        {state && !state.ok && <p className="sm:col-span-3 text-xs font-bold text-brand-red">{state.error}</p>}
        {done && <p className="sm:col-span-3 text-xs font-bold text-emerald-600">Password updated — all other sessions were signed out.</p>}
        <button disabled={pending} className="sm:col-span-3 py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition disabled:opacity-60">Update Password</button>
      </form>
    );
  }

  if (kind === "preferences") {
    const opt = (nameKey: string, label: string, desc: string, checked?: boolean) => (
      <label className="flex items-center justify-between gap-3 p-3 bg-brand-surface rounded-xl cursor-pointer">
        <span>
          <span className="block text-xs font-extrabold">{label}</span>
          <span className="block text-[10px] text-gray-500">{desc}</span>
        </span>
        <input type="checkbox" name={nameKey} defaultChecked={checked} className="w-4 h-4 accent-brand-red" />
      </label>
    );
    return (
      <form action={action} className="space-y-2">
        {opt("marketingEmail", "Email offers", "Sales, launches & discount codes by email", marketingEmail)}
        {opt("marketingSms", "SMS offers", "Promotional texts to your mobile", marketingSms)}
        {opt("marketingWhatsapp", "WhatsApp offers", "Promotions on WhatsApp", marketingWhatsapp)}
        {done && <p className="text-xs font-bold text-emerald-600">Preferences saved.</p>}
        <button disabled={pending} className="mt-3 px-5 py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition disabled:opacity-60">Save Preferences</button>
      </form>
    );
  }

  // deletion
  return (
    <form action={action} className="space-y-3">
      <textarea name="reason" rows={2} placeholder="Why are you leaving? (optional)" className={inputCls} />
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      {done ? (
        <p className="text-xs font-bold text-emerald-600">Request submitted — our team will review it.</p>
      ) : (
        <button disabled={pending} onClick={(e) => { if (!confirm("Request account deletion? Your profile and saved data will be erased after review.")) e.preventDefault(); }} className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-xl transition disabled:opacity-60">
          {pending ? "Submitting…" : "Request Deletion"}
        </button>
      )}
    </form>
  );
}
