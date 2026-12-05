"use client";

import { useActionState, useTransition } from "react";
import { saveRedirectAction, deleteRedirectAction } from "@/features/admin/crud";

type Redirect = { id: string; from: string; to: string; permanent: boolean; hits: number };

export default function RedirectsManager({ redirects }: { redirects: Redirect[] }) {
  const [state, action, pending] = useActionState(saveRedirectAction, null);
  const [delPending, startDel] = useTransition();

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {redirects.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-brand-surface border border-brand-border text-xs">
            <div className="min-w-0 flex-1">
              <p className="font-extrabold truncate">{r.from} <span className="text-gray-400">→</span> {r.to}</p>
              <p className="text-[10px] text-gray-400">{r.permanent ? "301 Permanent" : "302 Temporary"} • {r.hits} hits</p>
            </div>
            <button
              disabled={delPending}
              onClick={() => { if (confirm(`Delete redirect ${r.from}?`)) startDel(async () => { await deleteRedirectAction(r.id); }); }}
              className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-extrabold rounded-lg shrink-0"
            >Delete</button>
          </div>
        ))}
        {redirects.length === 0 && <p className="text-sm text-gray-400">No redirects yet</p>}
      </div>
      <form action={action} className="border-t border-brand-border pt-4 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-2">
        <input name="from" required placeholder="/old-path" className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-xs" />
        <input name="to" required placeholder="/new-path" className="px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-xs" />
        <select name="permanent" className="px-3 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-xs font-bold">
          <option value="true">301</option>
          <option value="false">302</option>
        </select>
        <button disabled={pending} className="px-4 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl disabled:opacity-50">Add</button>
      </form>
      {state?.ok && <p className="text-xs font-bold text-emerald-600">Saved</p>}
      {state && !state.ok && <p className="text-xs font-bold text-red-600">{state.error}</p>}
    </div>
  );
}
