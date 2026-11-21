"use client";

import { useTransition, useState } from "react";
import { moderateCorporateAction, moderateRmaAction } from "@/features/admin/crud";

const STATUSES = ["new", "in_review", "quoted", "approved", "rejected", "resolved", "closed"];

export default function CorporateModerate({ kind, id, status }: { kind: "quote" | "rma"; id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useState(status);
  const [msg, setMsg] = useState("");

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={current}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          startTransition(async () => {
            const r = kind === "quote" ? await moderateCorporateAction(id, v) : await moderateRmaAction(id, v);
            if (r.ok) setCurrent(v); else setMsg("Error");
          });
        }}
        className="px-2 py-1 bg-brand-surface border border-brand-border rounded-lg text-[10px] font-extrabold capitalize"
      >
        {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
      </select>
      {msg && <span className="text-[10px] text-brand-red">{msg}</span>}
    </div>
  );
}
