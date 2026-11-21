"use client";

import { useActionState, useState } from "react";
import { savePageAction, deletePageAction } from "@/features/admin/crud";

export default function PageForm({ page }: { page?: { id: string; title: string; slug: string; content: string; seoTitle: string | null; seoDesc: string | null; isPublished: boolean } }) {
  const [state, action, pending] = useActionState(savePageAction, null);
  const [open, setOpen] = useState(false);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const label = "block text-[10px] font-bold mb-1";

  if (page && !open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs font-bold text-brand-red">Edit page →</button>
    );
  }
  return (
    <form action={action} className="space-y-3 pt-2">
      {page && <input type="hidden" name="id" value={page.id} />}
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>Title</label><input name="title" required defaultValue={page?.title} className={input} /></div>
        <div><label className={label}>Slug</label><input name="slug" required defaultValue={page?.slug} className={input} /></div>
      </div>
      <div><label className={label}>Content (HTML allowed)</label><textarea name="content" rows={8} defaultValue={page?.content} className={input} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={label}>SEO Title</label><input name="seoTitle" defaultValue={page?.seoTitle ?? ""} className={input} /></div>
        <div><label className={label}>SEO Desc</label><input name="seoDesc" defaultValue={page?.seoDesc ?? ""} className={input} /></div>
      </div>
      <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isPublished" defaultChecked={page?.isPublished ?? true} className="accent-brand-red" /> Published</label>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="px-5 py-2.5 bg-brand-red text-white text-xs font-extrabold rounded-xl">{pending ? "…" : "Save"}</button>
        {page && <button type="button" onClick={() => { if (confirm("Delete this page?")) deletePageAction(page.id); }} className="px-4 py-2.5 bg-red-50 text-red-600 border border-red-200 text-xs font-extrabold rounded-xl">Delete</button>}
        {page && <button type="button" onClick={() => setOpen(false)} className="px-4 py-2.5 text-xs font-bold text-gray-500">Close</button>}
      </div>
    </form>
  );
}
