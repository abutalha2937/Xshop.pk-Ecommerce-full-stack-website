"use client";

import { useTransition, useState } from "react";
import { adjustStockAction } from "@/features/admin/crud";

export default function StockAdjustButton({ productId }: { productId: string }) {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex gap-1.5 items-center">
      <input id={`adj-${productId}`} type="number" placeholder="±qty" className="w-16 px-2 py-1.5 bg-brand-surface border border-brand-border rounded-lg text-xs" />
      <button
        disabled={pending}
        onClick={() => {
          const el = document.getElementById(`adj-${productId}`) as HTMLInputElement;
          const change = Number(el.value);
          if (!change) { setMsg("Enter qty"); return; }
          const reason = prompt("Reason (e.g. restock, damaged, correction)?", "Manual adjustment") ?? "Manual adjustment";
          startTransition(async () => {
            const r = await adjustStockAction(productId, null, change, reason);
            setMsg(r.ok ? "Done" : "Error");
            el.value = "";
            setTimeout(() => setMsg(""), 1500);
          });
        }}
        className="px-2.5 py-1.5 bg-brand-graphite text-white text-[10px] font-extrabold rounded-lg disabled:opacity-50"
      >
        {pending ? "…" : "Adjust"}
      </button>
      {msg && <span className="text-[10px] font-bold text-emerald-600">{msg}</span>}
    </div>
  );
}
