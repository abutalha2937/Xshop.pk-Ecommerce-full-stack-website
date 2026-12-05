"use client";

import { useState, useTransition } from "react";
import { recordPaymentAction, updatePaymentAction, recordRefundAction, processRefundAction } from "@/features/admin/payments";
import { PAYMENT_METHODS, PAYMENT_METHOD_META, PAYMENT_STATUS_META, type PaymentStatus } from "@/lib/constants";
import { formatPKR } from "@/lib/utils";

type Payment = {
  id: string; method: string; amount: number; status: string;
  gateway: string | null; reference: string | null; senderInfo: string | null;
  note: string | null; createdAt: string;
};
type Refund = {
  id: string; amount: number; reason: string | null; method: string | null;
  status: string; createdAt: string;
};

export default function OrderTransactionsPanel({
  orderId, payments, refunds, orderTotal,
}: {
  orderId: string; payments: Payment[]; refunds: Refund[]; orderTotal: number;
}) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  const [showPay, setShowPay] = useState(false);
  const [showRefund, setShowRefund] = useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? "Saved" : r.error ?? "Error");
      if (r.ok) { setShowPay(false); setShowRefund(false); }
      setTimeout(() => setMsg(""), 2500);
    });

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-extrabold">Transactions</h2>
        <div className="flex gap-1.5">
          <button onClick={() => setShowPay(!showPay)} className="px-2.5 py-1 bg-brand-graphite text-white text-[10px] font-extrabold rounded-lg">+ Payment</button>
          <button onClick={() => setShowRefund(!showRefund)} className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-extrabold rounded-lg">+ Refund</button>
        </div>
      </div>

      {showPay && (
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); run(() => recordPaymentAction(orderId, fd)); }} className="bg-brand-surface rounded-xl p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select name="method" required className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs">
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_META[m].label}</option>)}
            </select>
            <input name="amount" required inputMode="numeric" placeholder="Amount PKR" className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
            <select name="status" className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs">
              <option value="paid">Paid</option><option value="pending">Pending</option><option value="awaiting_verification">Awaiting Verification</option><option value="failed">Failed</option>
            </select>
            <input name="reference" placeholder="Txn reference" className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
          </div>
          <input name="senderInfo" placeholder="Sender account / details" className="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
          <button disabled={pending} className="w-full py-2 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50">Record Payment</button>
        </form>
      )}

      {showRefund && (
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); run(() => recordRefundAction(orderId, fd)); }} className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input name="amount" required inputMode="numeric" placeholder={`Amount (max ${orderTotal})`} className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
            <select name="method" className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs">
              <option value="bank_transfer">Bank Transfer</option><option value="jazzcash">JazzCash</option><option value="easypaisa">Easypaisa</option><option value="courier_cod_adjust">Courier COD Adjust</option>
            </select>
          </div>
          <input name="reason" placeholder="Refund reason" className="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
          <button disabled={pending} className="w-full py-2 bg-red-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50">Create Refund Request</button>
        </form>
      )}

      <div className="space-y-2">
        {payments.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2 text-xs border border-brand-border rounded-xl p-2.5">
            <div className="min-w-0">
              <p className="font-extrabold">{formatPKR(p.amount)} <span className="font-normal text-gray-500 uppercase">{p.method.replace(/_/g, " ")}</span></p>
              <p className="text-gray-500 truncate">{p.reference ?? p.senderInfo ?? "—"} • {new Date(p.createdAt).toLocaleDateString("en-PK")}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase ${PAYMENT_STATUS_META[p.status as PaymentStatus]?.badge ?? "bg-gray-100"}`}>
                {PAYMENT_STATUS_META[p.status as PaymentStatus]?.label ?? p.status}
              </span>
              {(p.status === "pending" || p.status === "awaiting_verification") && (
                <button disabled={pending} onClick={() => run(() => updatePaymentAction(p.id, "paid"))} className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-extrabold rounded-lg">Verify</button>
              )}
            </div>
          </div>
        ))}
        {refunds.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-2 text-xs border border-red-200 bg-red-50 rounded-xl p-2.5">
            <div className="min-w-0">
              <p className="font-extrabold text-red-700">−{formatPKR(r.amount)} <span className="font-normal text-gray-500">refund</span></p>
              <p className="text-gray-500 truncate">{r.reason ?? "—"} • {new Date(r.createdAt).toLocaleDateString("en-PK")}</p>
            </div>
            {r.status === "pending" ? (
              <div className="flex gap-1 shrink-0">
                <button disabled={pending} onClick={() => run(() => processRefundAction(r.id, "processed"))} className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-extrabold rounded-lg">Process</button>
                <button disabled={pending} onClick={() => run(() => processRefundAction(r.id, "rejected"))} className="px-2 py-0.5 bg-gray-500 text-white text-[9px] font-extrabold rounded-lg">Reject</button>
              </div>
            ) : (
              <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase shrink-0 ${r.status === "processed" ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-600"}`}>{r.status}</span>
            )}
          </div>
        ))}
        {payments.length === 0 && refunds.length === 0 && <p className="text-xs text-gray-400">No transactions recorded</p>}
      </div>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </div>
  );
}
