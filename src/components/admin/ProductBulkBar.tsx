"use client";

import { useState } from "react";
import { bulkProductAction } from "@/features/admin/products";

export default function ProductBulkBar() {
  const [ids, setIds] = useState<string[]>([]);

  const collect = () => {
    const checked = Array.from(document.querySelectorAll<HTMLInputElement>(".prod-check:checked")).map((c) => c.value);
    setIds(checked);
    return checked;
  };

  const run = async (action: "delete" | "publish" | "unpublish" | "featured") => {
    const list = collect();
    if (list.length === 0) { alert("Select products first"); return; }
    if (action === "delete" && !confirm(`Delete ${list.length} product(s)? This cannot be undone.`)) return;
    await bulkProductAction(list, action);
    window.location.reload();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 bg-white border border-brand-border rounded-2xl p-3">
      <span className="text-xs font-bold text-gray-500">Bulk:</span>
      <button onClick={() => run("publish")} className="px-3 py-1.5 bg-emerald-600 text-white text-[11px] font-extrabold rounded-lg">Publish</button>
      <button onClick={() => run("unpublish")} className="px-3 py-1.5 bg-amber-500 text-white text-[11px] font-extrabold rounded-lg">Unpublish</button>
      <button onClick={() => run("featured")} className="px-3 py-1.5 bg-brand-red text-white text-[11px] font-extrabold rounded-lg">Feature</button>
      <button onClick={() => run("delete")} className="px-3 py-1.5 bg-gray-700 text-white text-[11px] font-extrabold rounded-lg">Delete</button>
      <span className="text-[10px] text-gray-400 ml-auto">Select rows then choose an action</span>
    </div>
  );
}
