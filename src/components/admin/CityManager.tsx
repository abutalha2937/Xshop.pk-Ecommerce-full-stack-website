"use client";

import { useActionState, useState } from "react";
import { saveCityAction, deleteCityAction } from "@/features/admin/crud";

type City = { id: string; name: string; province: string | null; days: string | null; courier: string | null; fee: number; sortOrder: number; isActive: boolean };

function CityRow({ city }: { city: City }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(saveCityAction, null);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  if (!editing) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
        <div className="text-xs"><span className="font-extrabold">{city.name}</span> <span className="text-gray-400">{city.province} • {city.courier} • {city.days} • fee {city.fee}</span></div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(true)} className="text-[11px] font-bold text-brand-red">Edit</button>
          <button onClick={() => { if (confirm("Delete city?")) deleteCityAction(city.id); }} className="text-[11px] font-bold text-red-500">✕</button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="p-3 rounded-xl bg-brand-surface border border-brand-border grid grid-cols-2 sm:grid-cols-7 gap-2 items-center">
      <input type="hidden" name="id" value={city.id} />
      <input name="name" required defaultValue={city.name} placeholder="City" className={input} />
      <input name="province" defaultValue={city.province ?? ""} placeholder="Province" className={input} />
      <input name="courier" defaultValue={city.courier ?? ""} placeholder="Courier" className={input} />
      <input name="days" defaultValue={city.days ?? ""} placeholder="ETA (e.g. 2-3 days)" className={input} />
      <input name="fee" type="number" min="0" defaultValue={city.fee} placeholder="Fee" className={input} />
      <input name="sortOrder" type="number" defaultValue={city.sortOrder} className={input} />
      <div className="flex items-center gap-2 col-span-2 sm:col-span-7">
        <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked={city.isActive} className="accent-brand-red" /> Active</label>
        <button disabled={pending} className="px-4 py-1.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">{pending ? "…" : "Save"}</button>
        <button type="button" onClick={() => setEditing(false)} className="text-[10px] font-bold text-gray-500">Cancel</button>
      </div>
      {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function CityManager({ cities }: { cities: City[] }) {
  const [state, action, pending] = useActionState(saveCityAction, null);
  const [showNew, setShowNew] = useState(false);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  return (
    <div className="space-y-2">
      {cities.map((c) => <CityRow key={c.id} city={c} />)}
      {showNew ? (
        <form action={action} className="p-3 rounded-xl bg-brand-surface border border-dashed border-brand-border grid grid-cols-2 sm:grid-cols-7 gap-2 items-center">
          <input name="name" required placeholder="City" className={input} />
          <input name="province" placeholder="Province" className={input} />
          <input name="courier" placeholder="Courier" className={input} />
          <input name="days" placeholder="ETA" className={input} />
          <input name="fee" type="number" min="0" defaultValue={150} placeholder="Fee" className={input} />
          <input name="sortOrder" type="number" defaultValue={cities.length} className={input} />
          <div className="flex items-center gap-2 col-span-2 sm:col-span-7">
            <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
            <button disabled={pending} className="px-4 py-1.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">{pending ? "…" : "Add City"}</button>
            <button type="button" onClick={() => setShowNew(false)} className="text-[10px] font-bold text-gray-500">Cancel</button>
          </div>
          {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
        </form>
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ Add City</button>
      )}
    </div>
  );
}
