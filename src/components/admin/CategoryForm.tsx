"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveCategoryAction } from "@/features/admin/crud";
import MediaInput from "@/components/admin/MediaInput";

export default function CategoryForm({ category, parents }: {
  category?: { id: string; name: string; description: string | null; image: string | null; parentId: string | null; sortOrder: number; isActive: boolean; showInNav: boolean; seoTitle: string | null; seoDesc: string | null };
  parents: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(saveCategoryAction, null);
  const input = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";
  const label = "block text-xs font-bold mb-1";
  return (
    <form action={action} className="bg-white border border-brand-border rounded-3xl p-6 space-y-4 max-w-2xl">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div><label className={label}>Name *</label><input name="name" required defaultValue={category?.name} className={input} /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className={label}>Parent Category</label>
          <select name="parentId" defaultValue={category?.parentId ?? ""} className={input}>
            <option value="">— None (top level) —</option>
            {parents.filter((p) => p.id !== category?.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div><label className={label}>Sort Order</label><input name="sortOrder" type="number" defaultValue={category?.sortOrder ?? 0} className={input} /></div>
      </div>
      <div><label className={label}>Description</label><textarea name="description" rows={3} defaultValue={category?.description ?? ""} className={input} /></div>
      <div><label className={label}>Image</label><MediaInput name="image" defaultValue={category?.image} /></div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} className="accent-brand-red" /> Active</label>
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="showInNav" defaultChecked={category?.showInNav ?? true} className="accent-brand-red" /> Show in nav</label>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className={label}>SEO Title</label><input name="seoTitle" defaultValue={category?.seoTitle ?? ""} className={input} /></div>
        <div><label className={label}>SEO Description</label><input name="seoDesc" defaultValue={category?.seoDesc ?? ""} className={input} /></div>
      </div>
      {state && !state.ok && <p className="text-sm font-bold text-brand-red">{state.error}</p>}
      <div className="flex gap-3">
        <button disabled={pending} className="px-8 py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
        <Link href="/admin/categories" className="px-6 py-3 bg-white border border-brand-border font-bold text-sm rounded-xl">Cancel</Link>
      </div>
    </form>
  );
}
