"use client";

import { useState, useTransition } from "react";
import { createShipmentAction, updateShipmentStatusAction, updateShipmentTrackingAction } from "@/features/admin/shipments";
import { SHIPMENT_STATUSES } from "@/lib/constants";
import { COURIERS, COURIER_META } from "@/lib/constants";
import { formatPKR } from "@/lib/utils";

type Shipment = {
  id: string; courier: string; trackingNumber: string | null; status: string;
  codAmount: number | null; deliveredAt: string | null; createdAt: string;
};

export default function OrderShipmentsPanel({ orderId, shipments }: { orderId: string; shipments: Shipment[] }) {
  const [pending, startTransition] = useTransition();
  const [showBook, setShowBook] = useState(false);
  const [msg, setMsg] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? "Saved" : r.error ?? "Error");
      if (r.ok) setShowBook(false);
      setTimeout(() => setMsg(""), 2500);
    });

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-extrabold">Shipments</h2>
        <button onClick={() => setShowBook(!showBook)} className="px-2.5 py-1 bg-brand-graphite text-white text-[10px] font-extrabold rounded-lg">+ Book Shipment</button>
      </div>

      {showBook && (
        <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); run(() => createShipmentAction(orderId, fd)); }} className="bg-brand-surface rounded-xl p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select name="courier" required className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs">
              {COURIERS.map((c) => <option key={c} value={c}>{COURIER_META[c].label}</option>)}
            </select>
            <input name="trackingNumber" placeholder="Tracking / CN number" className="px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs" />
          </div>
          <button disabled={pending} className="w-full py-2 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50">Book Shipment</button>
        </form>
      )}

      <div className="space-y-2">
        {shipments.map((s) => {
          const trackUrl = s.trackingNumber ? COURIER_META[s.courier as keyof typeof COURIER_META]?.trackUrl?.replace("{tracking}", s.trackingNumber) : null;
          return (
            <div key={s.id} className="border border-brand-border rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <p className="font-extrabold">{COURIER_META[s.courier as keyof typeof COURIER_META]?.label ?? s.courier}</p>
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-lg text-[9px] font-extrabold uppercase">{s.status.replace(/_/g, " ")}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <input
                  defaultValue={s.trackingNumber ?? ""}
                  placeholder="Tracking number"
                  onBlur={(e) => { if (e.target.value !== (s.trackingNumber ?? "")) run(() => updateShipmentTrackingAction(s.id, e.target.value)); }}
                  className="flex-1 px-2 py-1 border border-brand-border rounded-lg text-xs"
                />
                {trackUrl && <a href={trackUrl} target="_blank" rel="noreferrer" className="px-2 py-1 bg-brand-graphite text-white text-[9px] font-extrabold rounded-lg">Track ↗</a>}
              </div>
              {s.codAmount != null && <p className="text-[10px] text-gray-500">COD: {formatPKR(s.codAmount)}</p>}
              <select
                defaultValue={s.status}
                disabled={pending}
                onChange={(e) => run(() => updateShipmentStatusAction(s.id, e.target.value))}
                className="w-full px-2 py-1.5 bg-brand-surface border border-brand-border rounded-lg text-[10px] font-bold"
              >
                {SHIPMENT_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, " ")}</option>)}
              </select>
            </div>
          );
        })}
        {shipments.length === 0 && <p className="text-xs text-gray-400">No shipments booked</p>}
      </div>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </div>
  );
}
