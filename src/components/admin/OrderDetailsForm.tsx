"use client";

import { useTransition, useState } from "react";
import { updateOrderDetailsAction } from "@/features/admin/crud";

export default function OrderDetailsForm({ orderId, courier, trackingNumber, adminNotes }: { orderId: string; courier: string | null; trackingNumber: string | null; adminNotes: string | null }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <form
      action={(fd) => startTransition(async () => {
        const r = await updateOrderDetailsAction(orderId, fd);
        setMsg(r.ok ? "Saved" : r.error ?? "Error");
        setTimeout(() => setMsg(""), 2000);
      })}
      className="bg-white border border-brand-border rounded-3xl p-5 space-y-3"
    >
      <h2 className="font-display font-extrabold">Shipping / Courier</h2>
      <input name="courier" defaultValue={courier ?? ""} placeholder="Courier (e.g. TCS, Leopards)" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      <input name="trackingNumber" defaultValue={trackingNumber ?? ""} placeholder="AWB / Tracking #" className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      <textarea name="adminNotes" defaultValue={adminNotes ?? ""} placeholder="Internal notes" rows={2} className="w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm" />
      <button disabled={pending} className="w-full py-3 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Save Details"}
      </button>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </form>
  );
}
