"use client";

import { useState, useTransition } from "react";
import { updateCustomerAction, toggleCustomerBlockAction } from "@/features/admin/crud";

export default function CustomerEditor({ id, notes, tags, isActive, blocked, blockedReason }: {
  id: string; notes: string | null; tags: string | null; isActive: boolean; blocked: boolean; blockedReason: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  const [active, setActive] = useState(isActive);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("isActive", String(active));
        startTransition(async () => {
          const r = await updateCustomerAction(id, fd);
          setMsg(r.ok ? "Saved" : r.error ?? "Error");
          setTimeout(() => setMsg(""), 2500);
        });
      }}
      className="bg-white border border-brand-border rounded-3xl p-5 space-y-3"
    >
      <h2 className="font-display font-extrabold">Manage</h2>
      <div>
        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-1">Tags (comma separated)</label>
        <input name="tags" defaultValue={tags ?? ""} placeholder="vip, repeat-buyer" className="w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs" />
      </div>
      <div>
        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-1">Internal Notes</label>
        <textarea name="notes" defaultValue={notes ?? ""} rows={3} placeholder="Staff-only notes…" className="w-full px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-xs" />
      </div>
      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 accent-brand-red" />
        Account active {active ? "" : "(login disabled)"}
      </label>
      <button disabled={pending} className="w-full py-2.5 bg-brand-graphite hover:bg-black text-white text-xs font-extrabold rounded-xl disabled:opacity-50">
        {pending ? "Saving…" : "Save"}
      </button>
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}

      <div className={`rounded-xl p-3 border ${blocked ? "bg-red-50 border-red-200" : "bg-brand-surface border-brand-border"}`}>
        <p className={`text-[10px] font-extrabold uppercase tracking-widest ${blocked ? "text-red-600" : "text-gray-400"}`}>
          {blocked ? "Blocked — checkout rejected for this phone" : "Blocklist"}
        </p>
        {blocked && blockedReason && <p className="text-[10px] text-red-500 mt-1">{blockedReason}</p>}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            const reason = blocked ? undefined : window.prompt("Block reason (fraud / repeat RTO / abuse)", "") ?? undefined;
            if (!blocked && !reason) return;
            startTransition(async () => {
              const r = await toggleCustomerBlockAction(id, reason);
              setMsg(r.ok ? (blocked ? "Unblocked" : "Blocked") : r.error ?? "Error");
            });
          }}
          className={`mt-2 w-full py-2 text-[10px] font-extrabold rounded-lg transition disabled:opacity-50 ${blocked ? "bg-white border border-red-300 text-red-600" : "bg-red-600 text-white hover:bg-red-700"}`}
        >
          {blocked ? "Remove from blocklist" : "Block customer"}
        </button>
      </div>
    </form>
  );
}
