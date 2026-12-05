"use client";

import { useState, useTransition } from "react";
import { refundToCreditAction } from "@/features/admin/giftcards";

export default function RefundToCredit({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5">
      <h2 className="font-display font-extrabold mb-1">Store Credit</h2>
      <p className="text-[10px] text-gray-500 mb-3">Issue a gift card for a refund — customer redeems it on a future order instead of cash.</p>
      <button
        disabled={pending}
        onClick={() => {
          const v = window.prompt("Credit amount in PKR", "");
          if (!v) return;
          const n = Math.round(Number(v));
          if (!Number.isFinite(n) || n <= 0) return;
          start(async () => {
            const r = await refundToCreditAction(orderId, n);
            setMsg(r.ok ? "Gift card issued" : (r.error ?? "Failed"));
          });
        }}
        className="w-full py-2.5 bg-white border-2 border-brand-red text-brand-red text-xs font-extrabold rounded-xl hover:bg-brand-red hover:text-white transition disabled:opacity-50"
      >
        {pending ? "Issuing…" : "Issue refund-to-credit"}
      </button>
      {msg && <p className="text-[10px] font-bold text-emerald-600 mt-2">{msg}</p>}
    </div>
  );
}
