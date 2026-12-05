"use client";

import { useState, useTransition } from "react";
import { issueStoreCreditAction, adjustLoyaltyPointsAction, processDeletionAction } from "@/features/admin/customers";

export function CreditIssueForm({ customerId }: { customerId: string }) {
  const [credit, setCredit] = useState("");
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, reset: () => void) => {
    setMsg(null);
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { reset(); setReason(""); setMsg({ ok: true, text: "Done" }); }
      else setMsg({ ok: false, text: r.error ?? "Failed" });
    });
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input value={credit} onChange={(e) => setCredit(e.target.value)} inputMode="numeric" placeholder="Credit ±Rs" className="px-3 py-2 border border-brand-border rounded-xl text-xs focus:outline-none focus:border-brand-black" />
        <input value={points} onChange={(e) => setPoints(e.target.value)} inputMode="numeric" placeholder="Points ±" className="px-3 py-2 border border-brand-border rounded-xl text-xs focus:outline-none focus:border-brand-black" />
      </div>
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required, logged)" className="w-full px-3 py-2 border border-brand-border rounded-xl text-xs focus:outline-none focus:border-brand-black" />
      <div className="flex gap-2">
        <button disabled={pending || !credit.trim() || !reason.trim()} onClick={() => run(() => issueStoreCreditAction(customerId, parseInt(credit, 10), reason), () => setCredit(""))} className="flex-1 px-3 py-2 bg-brand-black text-white text-[11px] font-bold rounded-xl disabled:opacity-40">
          Issue Credit
        </button>
        <button disabled={pending || !points.trim() || !reason.trim()} onClick={() => run(() => adjustLoyaltyPointsAction(customerId, parseInt(points, 10), reason), () => setPoints(""))} className="flex-1 px-3 py-2 border border-brand-border text-[11px] font-bold rounded-xl hover:bg-brand-surface disabled:opacity-40">
          Adjust Points
        </button>
      </div>
      {msg && <p className={`text-[11px] font-bold ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}

export function DeletionActions({ customerId }: { customerId: string }) {
  const [pending, startTransition] = useTransition();
  const run = (decision: "approve" | "reject") => {
    const label = decision === "approve" ? "anonymize this customer's personal data" : "reject the request";
    if (!confirm(`Confirm ${label}?`)) return;
    startTransition(async () => { await processDeletionAction(customerId, decision); });
  };
  return (
    <div className="flex gap-2 mt-3">
      <button disabled={pending} onClick={() => run("approve")} className="px-4 py-2 bg-amber-600 text-white text-xs font-bold rounded-xl disabled:opacity-40">Approve &amp; Anonymize</button>
      <button disabled={pending} onClick={() => run("reject")} className="px-4 py-2 border border-amber-400 text-amber-800 text-xs font-bold rounded-xl disabled:opacity-40">Reject</button>
    </div>
  );
}
