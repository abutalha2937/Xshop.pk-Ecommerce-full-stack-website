"use client";

import MediaInput from "@/components/admin/MediaInput";

import { useActionState, useState } from "react";
import { saveHeroSlideAction, deleteHeroSlideAction } from "@/features/admin/crud";

type Slide = { id: string; eyebrow: string | null; title: string; subtitle: string | null; image: string | null; priceTag: string | null; itemLabel: string | null; ctaText: string | null; ctaLink: string | null; sortOrder: number; isActive: boolean };

function SlideRow({ slide }: { slide: Slide }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(saveHeroSlideAction, null);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";
  if (!editing) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
        <div className="text-xs"><span className="font-extrabold">{slide.title}</span> {slide.isActive ? "" : "(hidden)"}</div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(true)} className="text-[11px] font-bold text-brand-red">Edit</button>
          <button onClick={() => { if (confirm("Delete slide?")) deleteHeroSlideAction(slide.id); }} className="text-[11px] font-bold text-red-500">✕</button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="p-3 rounded-xl bg-brand-surface border border-brand-border grid grid-cols-2 sm:grid-cols-4 gap-2">
      <input type="hidden" name="id" value={slide.id} />
      <div><label className={label}>Eyebrow</label><input name="eyebrow" defaultValue={slide.eyebrow ?? ""} className={input} /></div>
      <div><label className={label}>Title *</label><input name="title" required defaultValue={slide.title} className={input} /></div>
      <div className="col-span-2"><label className={label}>Subtitle</label><input name="subtitle" defaultValue={slide.subtitle ?? ""} className={input} /></div>
      <div className="col-span-2"><label className={label}>Image</label><MediaInput name="image" defaultValue={slide.image} /></div>
      <div><label className={label}>Price Tag</label><input name="priceTag" defaultValue={slide.priceTag ?? ""} className={input} /></div>
      <div><label className={label}>Item Label</label><input name="itemLabel" defaultValue={slide.itemLabel ?? ""} className={input} /></div>
      <div><label className={label}>CTA Text</label><input name="ctaText" defaultValue={slide.ctaText ?? ""} className={input} /></div>
      <div><label className={label}>CTA Link</label><input name="ctaLink" defaultValue={slide.ctaLink ?? ""} className={input} /></div>
      <div><label className={label}>Sort</label><input name="sortOrder" type="number" defaultValue={slide.sortOrder} className={input} /></div>
      <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked={slide.isActive} className="accent-brand-red" /> Active</label>
      <div className="col-span-2 flex gap-2">
        <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-[11px] font-extrabold rounded-lg">{pending ? "…" : "Save"}</button>
        <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 text-[11px] font-bold text-gray-500">Cancel</button>
      </div>
      {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function HeroSlideManager({ slides }: { slides: Slide[] }) {
  const [state, action, pending] = useActionState(saveHeroSlideAction, null);
  const [showNew, setShowNew] = useState(false);
  const input = "px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs w-full";
  const label = "block text-[9px] font-bold mb-0.5 text-gray-400 uppercase";
  return (
    <div className="space-y-2">
      {slides.map((s) => <SlideRow key={s.id} slide={s} />)}
      {showNew ? (
        <form action={action} className="p-3 rounded-xl bg-brand-surface border border-dashed border-brand-border grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div><label className={label}>Eyebrow</label><input name="eyebrow" className={input} /></div>
          <div><label className={label}>Title *</label><input name="title" required className={input} /></div>
          <div className="col-span-2"><label className={label}>Subtitle</label><input name="subtitle" className={input} /></div>
          <div className="col-span-2"><label className={label}>Image</label><MediaInput name="image" /></div>
          <div><label className={label}>Price Tag</label><input name="priceTag" className={input} /></div>
          <div><label className={label}>Item Label</label><input name="itemLabel" className={input} /></div>
          <div><label className={label}>CTA Text</label><input name="ctaText" className={input} /></div>
          <div><label className={label}>CTA Link</label><input name="ctaLink" className={input} /></div>
          <div><label className={label}>Sort</label><input name="sortOrder" type="number" defaultValue={slides.length} className={input} /></div>
          <label className="flex items-center gap-1.5 text-[11px] font-bold"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
          <div className="col-span-2 flex gap-2">
            <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-[11px] font-extrabold rounded-lg">{pending ? "…" : "Add Slide"}</button>
            <button type="button" onClick={() => setShowNew(false)} className="px-4 py-2 text-[11px] font-bold text-gray-500">Cancel</button>
          </div>
          {state && !state.ok && <p className="col-span-full text-[11px] font-bold text-brand-red">{state.error}</p>}
        </form>
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ Add Slide</button>
      )}
    </div>
  );
}
