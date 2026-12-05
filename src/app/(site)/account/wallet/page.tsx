import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatPKR } from "@/lib/utils";
import { Wallet, Star, ArrowDownRight, ArrowUpRight } from "lucide-react";

export const metadata = { title: "Wallet & Rewards" };

export default async function WalletPage() {
  const customer = await getCustomerSession();
  if (!customer) return null;

  const [txns, loyaltyTxns, settings] = await Promise.all([
    prisma.walletTransaction.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.loyaltyTransaction.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    getSettings(),
  ]);
  const loyaltyOn = String(settings.loyaltyEnabled ?? "false") === "true";

  return (
    <div className="space-y-6">
      <h1 className="font-display font-extrabold text-2xl flex items-center gap-2">
        <Wallet className="w-6 h-6 text-brand-red" /> Wallet &amp; Rewards
      </h1>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-brand-graphite text-white rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
          <p className="text-[10px] font-extrabold uppercase text-white/60">Store Credit Balance</p>
          <p className="font-display font-extrabold text-3xl mt-2">{formatPKR(customer.storeCredit)}</p>
          <p className="text-[11px] text-white/60 mt-1">Usable at checkout on any order</p>
        </div>
        <div className="bg-white border border-brand-border rounded-3xl p-6">
          <p className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500" /> Loyalty Points</p>
          <p className="font-display font-extrabold text-3xl mt-2">{customer.loyaltyPoints}</p>
          <p className="text-[11px] text-gray-500 mt-1">{loyaltyOn ? "Earn points on every delivered order" : "Loyalty program is not currently active"}</p>
        </div>
      </div>

      <div className="bg-white border border-brand-border rounded-3xl p-5">
        <h2 className="font-extrabold text-sm mb-3">Credit History</h2>
        {txns.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">No wallet transactions yet. Store credit from refunds and promotions will appear here.</p>
        ) : (
          <div className="divide-y divide-brand-border">
            {txns.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${t.amount >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                    {t.amount >= 0 ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold capitalize">{t.type.replace(/_/g, " ")}</p>
                    <p className="text-[10px] text-gray-500 truncate">{t.reason ?? "—"}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-extrabold ${t.amount >= 0 ? "text-emerald-600" : "text-red-500"}`}>{t.amount >= 0 ? "+" : ""}{formatPKR(t.amount)}</p>
                  <p className="text-[10px] text-gray-400">{t.createdAt.toLocaleDateString("en-PK")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {loyaltyTxns.length > 0 && (
        <div className="bg-white border border-brand-border rounded-3xl p-5">
          <h2 className="font-extrabold text-sm mb-3">Points History</h2>
          <div className="divide-y divide-brand-border">
            {loyaltyTxns.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold capitalize">{t.type.replace(/_/g, " ")}</p>
                  <p className="text-[10px] text-gray-500">{t.reason ?? "—"}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-extrabold ${t.points >= 0 ? "text-emerald-600" : "text-red-500"}`}>{t.points >= 0 ? "+" : ""}{t.points} pts</p>
                  <p className="text-[10px] text-gray-400">{t.createdAt.toLocaleDateString("en-PK")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
