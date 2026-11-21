"use client";

import { useActionState, useState } from "react";
import { saveFaqAction, deleteFaqAction } from "@/features/admin/crud";

type Faq = { id: string; question: string; answer: string; sortOrder: number; isActive: boolean };

function FaqRow({ faq }: { faq: Faq }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(saveFaqAction, null);
  if (!editing) {
    return (
      <div className="flex items-start justify-between gap-3 p-3 rounded-xl bg-brand-surface border border-brand-border">
        <div>
          <p className="text-sm font-extrabold">{faq.question}</p>
          <p className="text-xs text-gray-500 line-clamp-1">{faq.answer}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setEditing(true)} className="text-xs font-bold text-brand-red">Edit</button>
          <button onClick={() => { if (confirm("Delete FAQ?")) deleteFaqAction(faq.id); }} className="text-xs font-bold text-red-500">✕</button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="p-3 rounded-xl bg-brand-surface border border-brand-border space-y-2">
      <input type="hidden" name="id" value={faq.id} />
      <input name="question" defaultValue={faq.question} className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
      <textarea name="answer" defaultValue={faq.answer} rows={2} className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
      <div className="flex items-center gap-3">
        <input name="sortOrder" type="number" defaultValue={faq.sortOrder} className="w-20 px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
        <label className="flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" name="isActive" defaultChecked={faq.isActive} className="accent-brand-red" /> Active</label>
        <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-xs font-extrabold rounded-lg">{pending ? "…" : "Save"}</button>
        <button type="button" onClick={() => setEditing(false)} className="text-xs font-bold text-gray-500">Cancel</button>
      </div>
      {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
    </form>
  );
}

export default function FaqManager({ faqs }: { faqs: Faq[] }) {
  const [state, action, pending] = useActionState(saveFaqAction, null);
  const [showNew, setShowNew] = useState(false);
  return (
    <div className="space-y-2">
      {faqs.map((f) => <FaqRow key={f.id} faq={f} />)}
      {showNew ? (
        <form action={action} className="p-3 rounded-xl bg-brand-surface border border-dashed border-brand-border space-y-2">
          <input name="question" required placeholder="Question" className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
          <textarea name="answer" required placeholder="Answer" rows={2} className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
          <div className="flex items-center gap-3">
            <input name="sortOrder" type="number" defaultValue={faqs.length} className="w-20 px-3 py-2 bg-white border border-brand-border rounded-lg text-sm" />
            <label className="flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" name="isActive" defaultChecked className="accent-brand-red" /> Active</label>
            <button disabled={pending} className="px-4 py-2 bg-brand-red text-white text-xs font-extrabold rounded-lg">{pending ? "…" : "Add FAQ"}</button>
            <button type="button" onClick={() => setShowNew(false)} className="text-xs font-bold text-gray-500">Cancel</button>
          </div>
          {state && !state.ok && <p className="text-xs font-bold text-brand-red">{state.error}</p>}
        </form>
      ) : (
        <button onClick={() => setShowNew(true)} className="text-xs font-bold text-brand-red">+ Add FAQ</button>
      )}
    </div>
  );
}
