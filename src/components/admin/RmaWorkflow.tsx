"use client";

import { useState, useTransition } from "react";
import { decideRmaAction, markRmaReceivedAction, inspectRmaAction, resolveRmaAction } from "@/features/admin/returns";
import { RMA_STATUSES } from "@/lib/constants";

type Rma = {
  id: string; status: string; qty: number; condition: string | null;
  productId: string | null; orderId: string | null;
};

const badge: Record<string, string> = {
  new: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  in_transit: "bg-indigo-100 text-indigo-700",
  received: "bg-violet-100 text-violet-700",
  inspected: "bg-cyan-100 text-cyan-700",
  restocked: "bg-emerald-100 text-emerald-700",
  refunded: "bg-rose-100 text-rose-700",
  exchanged: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-200 text-gray-600",
};

export default function RmaWorkflow({ rma }: { rma: Rma }) {
  const [pending, startTransition] = useTransition();
  const [condition, setCondition] = useState("good");
  const [restockQty, setRestockQty] = useState(String(rma.qty || 1));
  const [msg, setMsg] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? "Done" : r.error ?? "Error");
      setTimeout(() => setMsg(""), 2500);
    });

  const s = rma.status;
  const btn = "px-2 py-0.5 text-white text-[9px] font-extrabold rounded-lg disabled:opacity-50";

  return (
    <div className="space-y-1.5">
      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase ${badge[s] ?? "bg-gray-100"}`}>
        {RMA_STATUSES.includes(s as (typeof RMA_STATUSES)[number]) ? s.replace(/_/g, " ") : s}
      </span>
      <div className="flex flex-wrap gap-1">
        {s === "new" && (
          <>
            <button disabled={pending} onClick={() => run(() => decideRmaAction(rma.id, "approved"))} className={`${btn} bg-emerald-600`}>Approve</button>
            <button disabled={pending} onClick={() => run(() => decideRmaAction(rma.id, "rejected"))} className={`${btn} bg-red-600`}>Reject</button>
          </>
        )}
        {(s === "approved" || s === "in_transit") && (
          <button disabled={pending} onClick={() => run(() => markRmaReceivedAction(rma.id))} className={`${btn} bg-violet-600`}>Mark Received</button>
        )}
        {s === "received" && (
          <div className="flex flex-wrap items-center gap-1">
            <select value={condition} onChange={(e) => setCondition(e.target.value)} className="px-1.5 py-0.5 border border-brand-border rounded-lg text-[9px] font-bold">
              <option value="good">Good</option><option value="damaged">Damaged</option><option value="defective">Defective</option>
            </select>
            {rma.productId && (
              <input value={restockQty} onChange={(e) => setRestockQty(e.target.value)} inputMode="numeric" title="Restock qty" className="w-10 px-1.5 py-0.5 border border-brand-border rounded-lg text-[9px]" />
            )}
            <button disabled={pending} onClick={() => run(() => inspectRmaAction(rma.id, condition, parseInt(restockQty, 10) || 0))} className={`${btn} bg-cyan-600`}>Inspect</button>
          </div>
        )}
        {(s === "inspected" || s === "restocked") && (
          <>
            {rma.orderId && <button disabled={pending} onClick={() => run(() => resolveRmaAction(rma.id, "refunded"))} className={`${btn} bg-rose-600`}>Mark Refunded</button>}
            <button disabled={pending} onClick={() => run(() => resolveRmaAction(rma.id, "exchanged"))} className={`${btn} bg-emerald-600`}>Exchanged</button>
            <button disabled={pending} onClick={() => run(() => resolveRmaAction(rma.id, "closed"))} className={`${btn} bg-gray-500`}>Close</button>
          </>
        )}
        {(s === "rejected" || s === "refunded" || s === "exchanged") && (
          <button disabled={pending} onClick={() => run(() => resolveRmaAction(rma.id, "closed"))} className={`${btn} bg-gray-500`}>Close</button>
        )}
      </div>
      {rma.condition && <p className="text-[9px] text-gray-400">Condition: {rma.condition}</p>}
      {msg && <p className="text-[9px] font-bold text-emerald-600">{msg}</p>}
    </div>
  );
}
