"use client";

import { useActionState, useState, useTransition } from "react";
import { createDraftAction, convertDraftAction, deleteDraftAction } from "@/features/admin/drafts";
import { formatPKR } from "@/lib/utils";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

type Product = { id: string; title: string; price: number; stock: number; sku: string | null };

export function DraftForm({ products }: { products: Product[] }) {
  const [state, action, pending] = useActionState(createDraftAction, null);
  const [rows, setRows] = useState<{ productId: string; qty: number }[]>([{ productId: "", qty: 1 }]);

  const total = rows.reduce((s, r) => {
    const p = products.find((x) => x.id === r.productId);
    return s + (p ? p.price * r.qty : 0);
  }, 0);

  return (
    <form action={action} className="space-y-3">
      <div className="space-y-2">
        <label className={label}>Products</label>
        {rows.map((r, i) => (
          <div key={i} className="flex gap-2">
            <select
              value={r.productId}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))}
              className={`${input} flex-1`}
            >
              <option value="">Select product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title} — {formatPKR(p.price)} ({p.stock} in stock)</option>)}
            </select>
            <input type="hidden" name="productId" value={r.productId} />
            <input
              name="qty" type="number" min={1} value={r.qty}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))}
              className={`${input} w-16`}
            />
            <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500 px-1">×</button>
          </div>
        ))}
        <button type="button" onClick={() => setRows([...rows, { productId: "", qty: 1 }])} className="text-[11px] font-extrabold text-brand-red">+ Add line</button>
        <p className="text-xs font-extrabold">Estimated: {formatPKR(total)} + shipping</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>Name *</label><input name="name" required className={input} /></div>
        <div><label className={label}>Phone *</label><input name="phone" required className={input} /></div>
      </div>
      <div><label className={label}>Email</label><input name="email" type="email" className={input} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>City</label><input name="city" className={input} /></div>
        <div><label className={label}>Address</label><input name="address" className={input} /></div>
      </div>
      <div><label className={label}>Notes</label><input name="notes" className={input} /></div>
      {state && !state.ok && <p className="text-[11px] font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-[11px] font-bold text-emerald-600">Draft {state.draftNumber} created</p>}
      <button disabled={pending} className="w-full py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Creating…" : "Save draft"}
      </button>
    </form>
  );
}

export function DraftRowActions({ draftId }: { draftId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="whitespace-nowrap text-right">
      <button
        disabled={pending}
        onClick={() => start(async () => {
          const r = await convertDraftAction(draftId);
          if (!r.ok) setMsg(r.error ?? "failed");
        })}
        className="text-[10px] font-extrabold text-emerald-700 hover:underline disabled:opacity-50 mr-2"
      >
        Convert →
      </button>
      <button
        disabled={pending}
        onClick={() => { if (confirm("Delete this draft?")) start(async () => { const r = await deleteDraftAction(draftId); setMsg(r.ok ? "" : (r.error ?? "")); }); }}
        className="text-[10px] font-extrabold text-gray-500 hover:text-red-500"
      >
        Delete
      </button>
      {msg && <p className="text-[9px] text-red-500">{msg}</p>}
    </div>
  );
}
