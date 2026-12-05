"use client";

import { useState } from "react";
import { useActionState } from "react";
import { submitReturnAction } from "@/features/account/actions";

const REASONS = ["Damaged product", "Defective product", "Wrong product received", "Missing item", "Not as described", "Other"];
const inputCls = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

export default function ReturnForm({ orders }: { orders: { id: string; orderNumber: string; items: { title: string; qty: number }[] }[] }) {
  const [orderId, setOrderId] = useState(orders[0]?.id ?? "");
  const order = orders.find((o) => o.id === orderId);
  const [itemTitle, setItemTitle] = useState(order?.items[0]?.title ?? "");
  const item = order?.items.find((i) => i.title === itemTitle);

  const [state, action, pending] = useActionState(async (_p: unknown, fd: FormData) => {
    const r = await submitReturnAction(_p, fd);
    if (r.ok) {
      const n = (r.data as { rmaNumber?: string })?.rmaNumber;
      return { ok: true, error: undefined, rmaNumber: n };
    }
    return { ok: false, error: r.error };
  }, null as { ok: boolean; error?: string; rmaNumber?: string } | null);

  if (state?.ok) {
    return (
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm">
        <p className="font-extrabold text-emerald-700">Return request submitted — {state.rmaNumber}</p>
        <p className="text-xs text-emerald-700 mt-1">We&apos;ll review it and update you here. It may take up to 48 hours.</p>
      </div>
    );
  }

  return (
    <form action={action} className="grid sm:grid-cols-2 gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Order</label>
        <select value={orderId} onChange={(e) => { setOrderId(e.target.value); const o = orders.find((x) => x.id === e.target.value); setItemTitle(o?.items[0]?.title ?? ""); }} className={inputCls + " mt-1"}>
          {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber}</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Product</label>
        <select name="itemTitle" value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} className={inputCls + " mt-1"}>
          {order?.items.map((i) => <option key={i.title} value={i.title}>{i.title} (×{i.qty})</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Quantity</label>
        <input name="qty" type="number" min={1} max={item?.qty ?? 1} defaultValue={1} className={inputCls + " mt-1"} />
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Reason *</label>
        <select name="reason" required className={inputCls + " mt-1"}>
          <option value="">Select reason…</option>
          {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Preferred Resolution</label>
        <select name="resolution" className={inputCls + " mt-1"}>
          <option value="refund">Refund</option>
          <option value="exchange">Exchange</option>
          <option value="replacement">Replacement</option>
        </select>
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Details</label>
        <input name="detail" placeholder="Describe the issue…" className={inputCls + " mt-1"} />
      </div>
      {state && !state.ok && <p className="sm:col-span-2 text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="sm:col-span-2 py-3 bg-brand-graphite hover:bg-brand-red text-white text-sm font-extrabold rounded-xl transition disabled:opacity-60">
        {pending ? "Submitting…" : "Submit Return Request"}
      </button>
    </form>
  );
}
