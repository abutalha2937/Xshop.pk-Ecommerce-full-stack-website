"use client";

import { useTransition, useState } from "react";
import { updateOrderDetailsAction } from "@/features/admin/crud";

export default function OrderDetailsForm({ orderId, courier, trackingNumber, adminNotes, tags, guestName, guestPhone, guestEmail, city, address, area }: {
  orderId: string; courier: string | null; trackingNumber: string | null; adminNotes: string | null; tags: string | null;
  guestName: string | null; guestPhone: string | null; guestEmail: string | null; city: string; address: string; area: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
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
      <input name="courier" defaultValue={courier ?? ""} placeholder="Courier (e.g. TCS, Leopards)" className={input} />
      <input name="trackingNumber" defaultValue={trackingNumber ?? ""} placeholder="AWB / Tracking #" className={input} />

      <h2 className="font-display font-extrabold pt-2">Customer &amp; Delivery</h2>
      <div className="grid grid-cols-2 gap-2">
        <input name="guestName" defaultValue={guestName ?? ""} placeholder="Name" className={input} />
        <input name="guestPhone" defaultValue={guestPhone ?? ""} placeholder="Phone" className={input} />
      </div>
      <input name="guestEmail" defaultValue={guestEmail ?? ""} placeholder="Email" className={input} />
      <div className="grid grid-cols-2 gap-2">
        <input name="city" defaultValue={city} placeholder="City" className={input} />
        <input name="area" defaultValue={area ?? ""} placeholder="Area" className={input} />
      </div>
      <textarea name="address" defaultValue={address} placeholder="Address" rows={2} className={input} />

      <h2 className="font-display font-extrabold pt-2">Tags &amp; Notes</h2>
      <input name="tags" defaultValue={tags ?? ""} placeholder="Tags — comma separated (vip, priority, fraud-check)" className={input} />
      <textarea name="adminNotes" defaultValue={adminNotes ?? ""} placeholder="Internal notes" rows={2} className={input} />

      <button disabled={pending} className="w-full py-3 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Save Details"}
      </button>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
    </form>
  );
}
