"use client";

import { useState, useTransition } from "react";
import { adminReplyTicketAction, adminSetTicketStatusAction } from "@/features/admin/customers";

const STATUSES = [
  { v: "open", l: "Open" },
  { v: "in_progress", l: "In Progress" },
  { v: "waiting_customer", l: "Waiting Customer" },
  { v: "resolved", l: "Resolved" },
  { v: "closed", l: "Closed" },
];

export default function TicketReplyBox({ ticketId, status }: { ticketId: string; status: string }) {
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reply = () => {
    setErr(null);
    startTransition(async () => {
      const r = await adminReplyTicketAction(ticketId, body);
      if (r.ok) setBody("");
      else setErr(r.error ?? "Failed");
    });
  };

  const setStatus = (s: string) => {
    startTransition(async () => {
      const r = await adminSetTicketStatusAction(ticketId, s);
      if (!r.ok) setErr(r.error ?? "Failed");
    });
  };

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-display font-extrabold">Reply & Status</h2>
        <div className="flex gap-1.5 flex-wrap">
          {STATUSES.map((s) => (
            <button key={s.v} disabled={pending} onClick={() => setStatus(s.v)}
              className={`px-2.5 py-1.5 text-[10px] font-extrabold rounded-lg uppercase disabled:opacity-40 ${status === s.v ? "bg-brand-black text-white" : "border border-brand-border text-gray-500 hover:bg-brand-surface"}`}>
              {s.l}
            </button>
          ))}
        </div>
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder="Reply to customer…" className="w-full px-4 py-3 border border-brand-border rounded-xl text-sm focus:outline-none focus:border-brand-black resize-none" />
      {err && <p className="text-xs text-red-600 font-semibold">{err}</p>}
      <button disabled={pending || body.trim().length < 2} onClick={reply} className="px-6 py-2.5 bg-brand-black text-white text-xs font-bold rounded-xl disabled:opacity-40">
        {pending ? "Sending…" : "Send Reply"}
      </button>
    </div>
  );
}
