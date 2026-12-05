"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { replyTicketAction } from "@/features/account/actions";

export default function TicketReply({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    setBusy(true); setErr(null);
    const r = await replyTicketAction(ticketId, body);
    setBusy(false);
    if (!r.ok) { setErr(r.error ?? "Failed"); return; }
    setBody("");
    router.refresh();
  }

  return (
    <div className="bg-white border border-brand-border rounded-2xl p-4 flex gap-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={2}
        placeholder="Write a reply…"
        className="flex-1 px-3 py-2 bg-brand-surface border border-brand-border rounded-xl text-sm"
      />
      <button onClick={send} disabled={busy || body.trim().length < 2} className="self-end px-5 py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition disabled:opacity-50">
        {busy ? "…" : "Send"}
      </button>
      {err && <p className="text-xs font-bold text-brand-red self-center">{err}</p>}
    </div>
  );
}
