"use client";

import { useState, useTransition } from "react";
import { createRecoveryLinkAction, markRecoverySentAction, markCartRecoveredAction } from "@/features/admin/analytics";

export default function AbandonedActions({ cartId, hasPhone, status }: { cartId: string; hasPhone: boolean; status: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <span className="inline-flex items-center gap-1.5">
      {status !== "recovered" && (
        <>
          <button
            onClick={() => start(async () => {
              const r = await createRecoveryLinkAction(cartId);
              if (r.ok && r.url) { setLink(r.url); await navigator.clipboard?.writeText(r.url).catch(() => {}); }
              else if (!r.ok) alert(r.error ?? "Failed");
            })}
            disabled={pending}
            className="px-2.5 py-1 bg-brand-ink text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50"
          >
            {pending ? "…" : link ? "Copy again" : "Recovery link"}
          </button>
          {link && hasPhone && (
            <button
              onClick={() => start(async () => { await markRecoverySentAction(cartId); })}
              className="px-2.5 py-1 bg-blue-600 text-white text-[10px] font-extrabold rounded-lg"
            >Mark sent</button>
          )}
          <button
            onClick={() => start(async () => { await markCartRecoveredAction(cartId); })}
            className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-lg"
          >Recovered</button>
        </>
      )}
      {link && <span className="text-[9px] font-bold text-emerald-600" title={link}>link copied</span>}
    </span>
  );
}
