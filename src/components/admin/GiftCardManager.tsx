"use client";

import { useActionState, useState, useTransition } from "react";
import { createGiftCardAction, adjustGiftCardAction, toggleGiftCardAction } from "@/features/admin/giftcards";
import { formatPKR } from "@/lib/utils";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

type Card = {
  id: string; code: string; balance: number; initialValue: number;
  customer: { name: string; phone: string } | null;
  expiresAt: Date | null; disabledAt: Date | null; note: string | null;
};

export function GiftCardForm() {
  const [state, action, pending] = useActionState(createGiftCardAction, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className={label}>Value (PKR) *</label><input name="value" type="number" min={1} required className={input} placeholder="5000" /></div>
      <div><label className={label}>Custom code (optional — auto-generated if blank)</label><input name="code" className={`${input} font-mono uppercase`} placeholder="GC-XXXX-XXXX-XXXX-XXXX" /></div>
      <div><label className={label}>Expires (optional)</label><input name="expiresAt" type="date" className={input} /></div>
      <div><label className={label}>Note</label><input name="note" className={input} placeholder="e.g. refund for order / promo" /></div>
      {state && !state.ok && <p className="text-[11px] font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-[11px] font-bold text-emerald-600">Issued</p>}
      <button disabled={pending} className="w-full py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Issuing…" : "Issue card"}
      </button>
    </form>
  );
}

export function GiftCardRow({ card }: { card: Card }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const active = !card.disabledAt && card.balance > 0;
  return (
    <tr className={card.disabledAt ? "opacity-50" : ""}>
      <td className="p-3 font-mono text-[11px] font-bold">{card.code}</td>
      <td className="p-3 font-extrabold">{formatPKR(card.balance)}</td>
      <td className="p-3 text-gray-500">{formatPKR(card.initialValue)}</td>
      <td className="p-3 text-gray-500">{card.customer ? `${card.customer.name} (${card.customer.phone})` : "—"}</td>
      <td className="p-3 text-gray-500">{card.expiresAt ? card.expiresAt.toLocaleDateString("en-PK") : "—"}</td>
      <td className="p-3">
        <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${card.disabledAt ? "bg-gray-100 text-gray-500" : active ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
          {card.disabledAt ? "Disabled" : card.balance > 0 ? "Active" : "Used up"}
        </span>
        {card.note && <p className="text-[9px] text-gray-400 mt-0.5">{card.note}</p>}
      </td>
      <td className="p-3 text-right whitespace-nowrap">
        <button
          disabled={pending}
          onClick={() => {
            const v = window.prompt("Adjustment amount in PKR (negative to deduct)", "");
            if (!v) return;
            const n = Math.round(Number(v));
            if (!Number.isFinite(n) || n === 0) return;
            start(async () => {
              const r = await adjustGiftCardAction(card.id, n);
              setMsg(r.ok ? "done" : (r.error ?? "failed"));
            });
          }}
          className="text-[10px] font-extrabold text-brand-red hover:underline disabled:opacity-50 mr-2"
        >
          Adjust
        </button>
        <button
          disabled={pending}
          onClick={() => start(async () => setMsg((await toggleGiftCardAction(card.id)).ok ? "done" : "failed"))}
          className="text-[10px] font-extrabold text-gray-600 hover:underline disabled:opacity-50"
        >
          {card.disabledAt ? "Enable" : "Disable"}
        </button>
        {msg && <p className="text-[9px] text-gray-400">{msg}</p>}
      </td>
    </tr>
  );
}
