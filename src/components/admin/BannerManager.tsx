"use client";

import { useActionState, useState } from "react";
import { saveBannerAction, deleteBannerAction } from "@/features/admin/crud";

type Banner = { id: string; title: string | null; image: string; mobileImage: string | null; link: string | null; placement: string; sortOrder: number; isActive: boolean };
const PLACEMENTS = ["home-top", "home-mid", "home-bottom", "category", "checkout", "sidebar"];

function BannerRow({ banner }: { banner: Banner }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(saveBannerAction, null);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";
  if (!editing) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
        <div className="text-xs flex items-center gap-2">
          {banner.image && <img src={banner.image} alt="" className="w-12 h-8 rounded object-cover border border-brand-border" />}
          <div><span className="font-extrabold">{banner.title ?? banner.placement}</span> <span className="text-[10px] text-gray-400 uppercase">[{banner.placement}] {banner.isActive ? "" : "(hidden)"}</span></div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(true)} className="text-[11px] font-bold text-brand-red">Edit</button>
          <button onClick={() => { if (confirm("Delete banner?")) deleteBannerAction(banner.id); }} className="text-[11px] font-bold text-red-500">✕</button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="p-3 rounded-xl bg-brand-surface border border-brand-border grid grid-cols-2 sm:grid-cols-4 gap-2">
      <input type="hidden" name="id" value={banner.id} />
      <div><label className={label}>Title</label><input name="title" defaultValue={banner.title ?? ""} className={input} /></div>
      <div><label className={label}>Image URL *</label><input name="image" required defaultValue={banner.image} className={input} /></div>
      <div className="col-span-2"><label className={label}>Mobile Image URL</label><input name="mobileImage" defaultValue={banner.mobileImage ?? ""} className={input} /></div>
      <div><label className={label}>Link</label><input name="link" defaultValue={banner.link ?? ""} className={input} /></div>
      <div><label className={label}>Placement</label>
        <select name="placement" defaultValue={banner.placement} className={input}>{PLACEMENTS.map((p) => <option key={p} value={p}>{p}</option>)}</select>
      </div>
      <div><label className={label}>Sort</label><input name="sortOrder" type="number" defaultValue={banner.sortOrder} className={input} /></div>
      <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked={banner.isActive} className="accent-brand-red" /> Active</label>
      <div className="col-span-2 flex gap-2">
        <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-[11px] font-extrabold rounded-lg">{pending ? "…" : "Save"}</button>
        <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 text-[11px] font-bold text-gray-500">Cancel</button>
      </div>
      {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function BannerManager({ banners }: { banners: Banner[] }) {
  const [state, action, pending] = useActionState(saveBannerAction, null);
  const [showNew, setShowNew] = useState(false);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";
  return (
    <div className="space-y-2">
      {banners.map((b) => <BannerRow key={b.id} banner={b} />)}
      {showNew ? (
        <form action={action} className="p-3 rounded-xl bg-brand-surface border border-dashed border-brand-border grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div><label className={label}>Title</label><input name="title" className={input} /></div>
          <div><label className={label}>Image URL *</label><input name="image" required className={input} /></div>
          <div className="col-span-2"><label className={label}>Mobile Image URL</label><input name="mobileImage" className={input} /></div>
          <div><label className={label}>Link</label><input name="link" className={input} /></div>
          <div><label className={label}>Placement</label>
            <select name="placement" className={input}>{PLACEMENTS.map((p) => <option key={p} value={p}>{p}</option>)}</select>
          </div>
          <div><label className={label}>Sort</label><input name="sortOrder" type="number" defaultValue={0} className={input} /></div>
          <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
          <div className="col-span-2 flex gap-2">
            <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-[11px] font-extrabold rounded-lg">{pending ? "…" : "Add Banner"}</button>
            <button type="button" onClick={() => setShowNew(false)} className="px-4 py-2 text-[11px] font-bold text-gray-500">Cancel</button>
          </div>
          {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
        </form>
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ Add Banner</button>
      )}
    </div>
  );
}
