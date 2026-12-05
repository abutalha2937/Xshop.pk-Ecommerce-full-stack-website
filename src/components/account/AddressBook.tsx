"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveAddressAction, deleteAddressAction, setDefaultAddressAction } from "@/features/account/actions";
import { PK_PROVINCES } from "@/lib/utils";
import { MapPin, Plus, Pencil, Trash2, Star, X } from "lucide-react";

type Addr = {
  id: string; label: string; name: string; phone: string;
  city: string; area: string | null; address: string; landmark: string | null; isDefault: boolean;
};

const LABELS = ["Home", "Office", "Other"];
const inputCls = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

export default function AddressBook({ addresses, defaultPhone, defaultName }: { addresses: Addr[]; defaultPhone: string; defaultName: string }) {
  const [editing, setEditing] = useState<Addr | "new" | null>(null);
  const [state, action, pending] = useActionState(async (_p: unknown, fd: FormData) => {
    const r = await saveAddressAction(_p, fd);
    if (r.ok) setEditing(null);
    return r;
  }, null);
  const [busy, setBusy] = useState<string | null>(null);

  async function del(id: string) {
    if (!confirm("Delete this address?")) return;
    setBusy(id); await deleteAddressAction(id); setBusy(null);
  }
  async function makeDefault(id: string) {
    setBusy(id); await setDefaultAddressAction(id); setBusy(null);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((a) => (
          <div key={a.id} className={`bg-white border rounded-2xl p-5 relative ${a.isDefault ? "border-brand-red" : "border-brand-border"}`}>
            {a.isDefault && <span className="absolute top-3 right-3 text-[9px] font-extrabold bg-brand-red text-white px-2 py-0.5 rounded-lg uppercase">Default</span>}
            <p className="font-extrabold text-sm flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-brand-red" /> {a.label}</p>
            <p className="text-sm mt-2">{a.name} · {a.phone}</p>
            <p className="text-xs text-gray-600 mt-1">{a.address}{a.area ? `, ${a.area}` : ""}</p>
            <p className="text-xs text-gray-600">{a.city}{a.landmark ? ` — ${a.landmark}` : ""}</p>
            <div className="flex gap-2 mt-4">
              {!a.isDefault && (
                <button onClick={() => makeDefault(a.id)} disabled={busy === a.id} className="px-3 py-1.5 bg-brand-surface border border-brand-border hover:border-brand-red text-[10px] font-extrabold rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                  <Star className="w-3 h-3" /> Set Default
                </button>
              )}
              <button onClick={() => setEditing(a)} className="px-3 py-1.5 bg-brand-surface border border-brand-border hover:border-brand-red text-[10px] font-extrabold rounded-lg inline-flex items-center gap-1">
                <Pencil className="w-3 h-3" /> Edit
              </button>
              <button onClick={() => del(a.id)} disabled={busy === a.id} className="px-3 py-1.5 bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 text-[10px] font-extrabold rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          </div>
        ))}

        {/* Add card */}
        <button onClick={() => setEditing("new")} className="min-h-[160px] border-2 border-dashed border-brand-border hover:border-brand-red rounded-2xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-brand-red transition">
          <Plus className="w-7 h-7" />
          <span className="text-xs font-extrabold">Add New Address</span>
        </button>
      </div>

      {/* Form modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-extrabold text-lg">{editing === "new" ? "Add Address" : "Edit Address"}</h2>
              <button onClick={() => setEditing(null)} className="w-8 h-8 rounded-lg bg-brand-surface flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <form action={action} className="grid grid-cols-2 gap-3">
              {editing !== "new" && <input type="hidden" name="id" value={editing.id} />}
              <div className="col-span-2">
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Label</label>
                <div className="flex gap-2 mt-1">
                  {LABELS.map((l) => (
                    <label key={l} className="flex-1">
                      <input type="radio" name="label" value={l} defaultChecked={(editing === "new" ? "Home" : editing.label) === l} className="peer sr-only" />
                      <span className="block text-center py-2 rounded-xl border border-brand-border text-xs font-bold cursor-pointer peer-checked:bg-brand-graphite peer-checked:text-white peer-checked:border-brand-graphite transition">{l}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Recipient Name *</label>
                <input name="name" required defaultValue={editing === "new" ? defaultName : editing.name} className={inputCls + " mt-1"} />
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Mobile *</label>
                <input name="phone" required defaultValue={editing === "new" ? defaultPhone : editing.phone} placeholder="03XXXXXXXXX" className={inputCls + " mt-1"} />
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Province</label>
                <select name="province" defaultValue="" className={inputCls + " mt-1"}>
                  <option value="">Select province…</option>
                  {PK_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">City *</label>
                <input name="city" required defaultValue={editing === "new" ? "" : editing.city} placeholder="e.g. Lahore" className={inputCls + " mt-1"} />
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Area / Locality</label>
                <input name="area" defaultValue={editing === "new" ? "" : editing.area ?? ""} placeholder="e.g. DHA Phase 5" className={inputCls + " mt-1"} />
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Landmark</label>
                <input name="landmark" defaultValue={editing === "new" ? "" : editing.landmark ?? ""} placeholder="e.g. Near mosque" className={inputCls + " mt-1"} />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] font-extrabold uppercase text-gray-500">Street Address *</label>
                <textarea name="address" required rows={2} defaultValue={editing === "new" ? "" : editing.address} placeholder="House/flat, street, block…" className={inputCls + " mt-1"} />
              </div>
              <label className="col-span-2 flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" name="isDefault" defaultChecked={editing === "new" ? addresses.length === 0 : editing.isDefault} className="accent-brand-red" />
                Set as default delivery address
              </label>
              {state && !state.ok && <p className="col-span-2 text-xs font-bold text-brand-red">{state.error}</p>}
              <button disabled={pending} className="col-span-2 py-3 bg-brand-graphite hover:bg-brand-red text-white text-sm font-extrabold rounded-xl transition disabled:opacity-60">
                {pending ? "Saving…" : "Save Address"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
