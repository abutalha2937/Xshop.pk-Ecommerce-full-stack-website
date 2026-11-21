"use client";

import { useTransition, useState } from "react";
import { updateOrderStatusAction } from "@/features/admin/crud";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"];

export default function OrderStatusForm({ orderId, current }: { orderId: string; current: string }) {
  const [status, setStatus] = useState(current);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
      <h2 className="font-display font-extrabold">Update Status</h2>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm font-bold">
        {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
      </select>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      <button
        disabled={pending || status === current}
        onClick={() => startTransition(async () => {
          const r = await updateOrderStatusAction(orderId, status, note);
          setMsg(r.ok ? "Updated" : r.error ?? "Error");
          if (r.ok) setTimeout(() => setMsg(""), 2000);
        })}
        className="w-full py-3 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl disabled:opacity-50"
      >
        {pending ? "Updating…" : status === current ? "No change" : "Update Status"}
      </button>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </div>
  );
}
