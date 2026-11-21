"use client";

import { useActionState, useState } from "react";
import { saveMenuItemAction, deleteMenuItemAction } from "@/features/admin/crud";

type Item = { id: string; label: string; url: string; location: string; sortOrder: number; isActive: boolean };

function Row({ item }: { item: Item }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(saveMenuItemAction, null);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  if (!editing) {
    return (
      <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-surface border border-brand-border">
        <div className="text-xs"><span className="font-extrabold">{item.label}</span> <span className="text-gray-400">→ {item.url}</span> <span className="text-[9px] text-gray-400 uppercase">[{item.location}]</span></div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(true)} className="text-[11px] font-bold text-brand-red">Edit</button>
          <button onClick={() => { if (confirm("Delete menu item?")) deleteMenuItemAction(item.id); }} className="text-[11px] font-bold text-red-500">✕</button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="p-2.5 rounded-xl bg-brand-surface border border-brand-border grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
      <input type="hidden" name="id" value={item.id} />
      <input name="label" defaultValue={item.label} placeholder="Label" className={input} />
      <input name="url" defaultValue={item.url} placeholder="/shop" className={input} />
      <select name="location" defaultValue={item.location} className={input}>
        <option value="header">Header</option>
        <option value="footer">Footer</option>
      </select>
      <input name="sortOrder" type="number" defaultValue={item.sortOrder} className={input} />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-[10px] font-bold"><input type="checkbox" name="isActive" defaultChecked={item.isActive} className="accent-brand-red" /> Active</label>
        <button disabled={pending} className="px-3 py-1.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">Save</button>
        <button type="button" onClick={() => setEditing(false)} className="text-[10px] font-bold text-gray-500">✕</button>
      </div>
      {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function MenuManager({ items }: { items: Item[] }) {
  const [state, action, pending] = useActionState(saveMenuItemAction, null);
  const [showNew, setShowNew] = useState(false);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  const headers = items.filter((i) => i.location === "header");
  const footers = items.filter((i) => i.location === "footer");
  return (
    <div className="space-y-4">
      {(["header", "footer"] as const).map((loc) => (
        <div key={loc} className="space-y-2">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">{loc} menu</p>
          {(loc === "header" ? headers : footers).map((i) => <Row key={i.id} item={i} />)}
        </div>
      ))}
      {showNew ? (
        <form action={action} className="p-3 rounded-xl bg-brand-surface border border-dashed border-brand-border grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
          <input name="label" required placeholder="Label" className={input} />
          <input name="url" required placeholder="/shop" className={input} />
          <select name="location" className={input}><option value="header">Header</option><option value="footer">Footer</option></select>
          <input name="sortOrder" type="number" defaultValue={0} className={input} />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-[10px] font-bold"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
            <button disabled={pending} className="px-3 py-1.5 bg-brand-red text-white text-[10px] font-extrabold rounded-lg">{pending ? "…" : "Add"}</button>
            <button type="button" onClick={() => setShowNew(false)} className="text-[10px] font-bold text-gray-500">✕</button>
          </div>
          {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
        </form>
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ Add Menu Item</button>
      )}
    </div>
  );
}
