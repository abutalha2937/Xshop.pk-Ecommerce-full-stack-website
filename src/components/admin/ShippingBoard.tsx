"use client";

import { useActionState, useState, useTransition } from "react";
import { saveCourierSettingsAction, refreshShipmentStatusAction, updateShipmentStatusAction } from "@/features/admin/shipments";
import { markCodSettledAction } from "@/features/admin/crud";
import { SHIPMENT_STATUSES } from "@/lib/constants";

const input = "w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs";
const label = "block text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1";

export function CourierSettingsForm({ settings, couriers }: {
  settings: Record<string, string | undefined>;
  couriers: { key: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(saveCourierSettingsAction, null);
  return (
    <form action={action} className="space-y-6">
      {couriers.map((c) => (
        <fieldset key={c.key} className="border border-brand-border rounded-2xl p-4 space-y-3">
          <legend className="px-2 text-xs font-extrabold">{c.name}</legend>
          <label className="flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" name={`courier_${c.key}_enabled`} defaultChecked={settings[`courier_${c.key}_enabled`] === "true"} /> Enabled
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={label}>API key {settings[`courier_${c.key}_api_key`] ? "(saved)" : ""}</label>
              <input name={`courier_${c.key}_api_key`} type="password" placeholder={settings[`courier_${c.key}_api_key`] ? "••••••" : ""} className={input} />
            </div>
            <div><label className={label}>Account no.</label><input name={`courier_${c.key}_account_no`} defaultValue={settings[`courier_${c.key}_account_no`] ?? ""} className={input} /></div>
            <div><label className={label}>Origin / warehouse</label><input name={`courier_${c.key}_origin`} defaultValue={settings[`courier_${c.key}_origin`] ?? ""} className={input} /></div>
            <div><label className={label}>Service type</label><input name={`courier_${c.key}_service`} defaultValue={settings[`courier_${c.key}_service`] ?? ""} placeholder="overnight / economy" className={input} /></div>
            <div>
              <label className={label}>Webhook secret {settings[`courier_${c.key}_webhook_secret`] ? "(saved)" : ""}</label>
              <input name={`courier_${c.key}_webhook_secret`} type="password" placeholder={settings[`courier_${c.key}_webhook_secret`] ? "••••••" : ""} className={input} />
            </div>
          </div>
        </fieldset>
      ))}
      {state && !state.ok && <p className="text-[11px] font-bold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-[11px] font-bold text-emerald-600">Saved</p>}
      <button disabled={pending} className="px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Save courier settings"}
      </button>
    </form>
  );
}

export function ShipmentRefreshButton({ shipmentId }: { shipmentId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="text-right">
      <button
        disabled={pending}
        onClick={() => start(async () => {
          const r = await refreshShipmentStatusAction(shipmentId);
          setMsg(r.ok ? "Refreshed" : (r.error ?? "Failed"));
        })}
        className="text-[10px] font-extrabold text-brand-red hover:underline disabled:opacity-50"
      >
        {pending ? "…" : "Refresh"}
      </button>
      {msg && <p className="text-[9px] text-gray-400">{msg}</p>}
    </div>
  );
}

export function CodSettleButton({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        const ref = window.prompt("Settlement reference (optional)") ?? undefined;
        start(async () => { await markCodSettledAction(orderId, ref); });
      }}
      className="text-[10px] font-extrabold text-emerald-700 hover:underline disabled:opacity-50"
    >
      {pending ? "…" : "Mark settled"}
    </button>
  );
}

export function ShipmentStatusSelect({ shipmentId, status }: { shipmentId: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(async () => { await updateShipmentStatusAction(shipmentId, e.target.value); })}
      className="px-2 py-1 border border-brand-border rounded-lg text-[11px] font-bold bg-white"
    >
      {SHIPMENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
    </select>
  );
}
