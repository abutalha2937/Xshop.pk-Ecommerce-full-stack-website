"use client";

import { useState, useTransition } from "react";
import { updatePaymentStatusAction, markCodCollectedAction, markCodSettledAction, markRtoAction } from "@/features/admin/crud";
import { PAYMENT_STATUSES, PAYMENT_STATUS_META } from "@/lib/constants";

export default function OrderPaymentPanel({
  orderId,
  paymentMethod,
  paymentStatus,
  codAmount,
  codCollectedAt,
  codSettledAt,
  rtoAt,
}: {
  orderId: string;
  paymentMethod: string;
  paymentStatus: string;
  codAmount: number | null;
  codCollectedAt: string | null;
  codSettledAt: string | null;
  rtoAt: string | null;
}) {
  const [status, setStatus] = useState(paymentStatus);
  const [ref, setRef] = useState("");
  const [rtoCharges, setRtoCharges] = useState("");
  const [rtoReason, setRtoReason] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? "Saved" : r.error ?? "Error");
      setTimeout(() => setMsg(""), 2500);
    });

  const isCod = paymentMethod === "cod";

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
      <h2 className="font-display font-extrabold">Payment</h2>
      <p className="text-sm font-bold uppercase">{paymentMethod.replace(/_/g, " ")}</p>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm font-bold">
        {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_META[s].label}</option>)}
      </select>
      {status !== paymentStatus && (
        <button disabled={pending} onClick={() => run(() => updatePaymentStatusAction(orderId, status))} className="w-full py-2.5 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
          Update Payment Status
        </button>
      )}

      {isCod && codAmount != null && (
        <div className="border-t border-brand-border pt-3 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">COD Reconciliation</p>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Collected from customer</span>
            {codCollectedAt ? (
              <span className="font-bold text-emerald-600">✓ {new Date(codCollectedAt).toLocaleDateString("en-PK")}</span>
            ) : (
              <button disabled={pending} onClick={() => run(() => markCodCollectedAction(orderId))} className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50">Mark Collected</button>
            )}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Settled by courier</span>
            {codSettledAt ? (
              <span className="font-bold text-emerald-600">✓ {new Date(codSettledAt).toLocaleDateString("en-PK")}</span>
            ) : codCollectedAt ? (
              <div className="flex gap-1">
                <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Ref" className="w-20 px-2 py-1 border border-brand-border rounded-lg text-[10px]" />
                <button disabled={pending} onClick={() => run(() => markCodSettledAction(orderId, ref || undefined))} className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50">Settle</button>
              </div>
            ) : <span className="text-gray-400">—</span>}
          </div>
        </div>
      )}

      {!rtoAt && (
        <div className="border-t border-brand-border pt-3 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">Return to Origin (RTO)</p>
          <div className="flex gap-2">
            <input value={rtoCharges} onChange={(e) => setRtoCharges(e.target.value)} placeholder="Charges PKR" inputMode="numeric" className="w-1/2 px-2.5 py-1.5 border border-brand-border rounded-lg text-xs" />
            <input value={rtoReason} onChange={(e) => setRtoReason(e.target.value)} placeholder="Reason" className="w-1/2 px-2.5 py-1.5 border border-brand-border rounded-lg text-xs" />
          </div>
          <button disabled={pending} onClick={() => run(() => markRtoAction(orderId, rtoCharges ? parseInt(rtoCharges, 10) : undefined, rtoReason || undefined))} className="w-full py-2 bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold rounded-xl disabled:opacity-50">
            Mark RTO — order returned
          </button>
        </div>
      )}
      {rtoAt && <p className="text-xs text-red-600 font-bold">RTO received {new Date(rtoAt).toLocaleDateString("en-PK")}</p>}
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </div>
  );
}
