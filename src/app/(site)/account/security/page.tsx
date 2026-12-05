import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { ShieldCheck, User, Lock, Bell, Trash2, Package } from "lucide-react";
import SecurityForms from "@/components/account/SecurityForms";
import ClaimOrderForm from "@/components/account/ClaimOrderForm";
import { signOutAllDevicesAction, cancelDeletionAction } from "@/features/account/actions";

export const metadata = { title: "Security & Settings" };

export default async function SecurityPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const [addresses, deletionReq, sessionsInfo] = await Promise.all([
    prisma.address.count({ where: { customerId: customer.id } }),
    prisma.accountDeletionRequest.findUnique({ where: { customerId: customer.id } }),
    Promise.resolve(null),
  ]);

  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-brand-red" /> Security &amp; Settings
      </h1>

      {/* Account details */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm flex items-center gap-2 mb-4"><User className="w-4 h-4 text-brand-red" /> Account Details</h2>
        <SecurityForms
          kind="profile"
          name={customer.name}
          email={customer.email ?? ""}
          phone={customer.phone}
          dob={customer.dob ? customer.dob.toISOString().slice(0, 10) : ""}
        />
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-brand-surface rounded-xl">
            <p className="text-[10px] font-extrabold uppercase text-gray-400">Phone</p>
            <p className="font-bold mt-0.5">{customer.phone}</p>
            <p className={`text-[10px] font-bold mt-0.5 ${customer.phoneVerifiedAt ? "text-emerald-600" : "text-gray-400"}`}>{customer.phoneVerifiedAt ? "✓ Verified" : "Not verified"}</p>
          </div>
          <div className="p-3 bg-brand-surface rounded-xl">
            <p className="text-[10px] font-extrabold uppercase text-gray-400">Email</p>
            <p className="font-bold mt-0.5">{customer.email ?? "—"}</p>
            <p className={`text-[10px] font-bold mt-0.5 ${customer.emailVerifiedAt ? "text-emerald-600" : "text-gray-400"}`}>{customer.emailVerifiedAt ? "✓ Verified" : customer.email ? "Not verified" : "—"}</p>
          </div>
          <div className="p-3 bg-brand-surface rounded-xl">
            <p className="text-[10px] font-extrabold uppercase text-gray-400">Last sign-in</p>
            <p className="font-bold mt-0.5">{customer.lastLoginAt ? customer.lastLoginAt.toLocaleString("en-PK") : "—"}</p>
          </div>
          <div className="p-3 bg-brand-surface rounded-xl">
            <p className="text-[10px] font-extrabold uppercase text-gray-400">Saved addresses</p>
            <p className="font-bold mt-0.5">{addresses}</p>
          </div>
        </div>
      </div>

      {/* Password */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm flex items-center gap-2 mb-4"><Lock className="w-4 h-4 text-brand-red" /> Change Password</h2>
        <SecurityForms kind="password" name="" email="" phone="" dob="" />
      </div>

      {/* Preferences */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm flex items-center gap-2 mb-1"><Bell className="w-4 h-4 text-brand-red" /> Communication Preferences</h2>
        <p className="text-[11px] text-gray-500 mb-4">Order updates always reach you — these are optional marketing channels only.</p>
        <SecurityForms
          kind="preferences"
          name="" email="" phone="" dob=""
          marketingEmail={customer.marketingEmail}
          marketingSms={customer.marketingSms}
          marketingWhatsapp={customer.marketingWhatsapp}
        />
      </div>

      {/* Claim guest order */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm flex items-center gap-2 mb-2"><Package className="w-4 h-4 text-brand-red" /> Claim a Guest Order</h2>
        <p className="text-[11px] text-gray-500 mb-3">Ordered as a guest? Enter the order number — if the phone on it matches this account, it&apos;ll be linked here.</p>
        <ClaimOrderForm />
      </div>

      {/* Sessions */}
      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm mb-2">Sessions</h2>
        <p className="text-xs text-gray-500 mb-3">You&apos;re signed in on this device. Signing out everywhere ends all sessions including this one.</p>
        <form action={signOutAllDevicesAction}>
          <button className="px-4 py-2.5 bg-brand-surface border border-brand-border hover:border-brand-red text-xs font-extrabold rounded-xl transition">Sign out of all devices</button>
        </form>
      </div>

      {/* Danger zone */}
      <div className="bg-white border border-red-200 rounded-3xl p-5">
        <h2 className="font-extrabold text-sm flex items-center gap-2 text-red-600 mb-2"><Trash2 className="w-4 h-4" /> Delete Account</h2>
        {deletionReq?.status === "pending" ? (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-bold">Deletion request pending review — our team will process it shortly.</p>
            <form action={async () => { "use server"; await cancelDeletionAction(); }}>
              <button className="text-xs font-bold text-gray-500 hover:underline">Cancel request</button>
            </form>
          </div>
        ) : (
          <>
            <p className="text-xs text-gray-500 mb-3">Requests removal of your personal data. Order &amp; financial records are preserved where legally required; your profile, addresses and sessions are erased.</p>
            <SecurityForms kind="deletion" name="" email="" phone="" dob="" />
          </>
        )}
      </div>
    </div>
  );
}
