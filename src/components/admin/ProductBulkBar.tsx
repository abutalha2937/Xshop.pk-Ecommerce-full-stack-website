"use client";

import { bulkProductAction } from "@/features/admin/products";

export default function ProductBulkBar() {
  const collect = () => {
    return Array.from(document.querySelectorAll<HTMLInputElement>(".prod-check:checked")).map((c) => c.value);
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
      <button onClick={() => run("publish")} className="h-9 px-3.5 inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl transition shadow-sm">Publish</button>
      <button onClick={() => run("unpublish")} className="h-9 px-3.5 inline-flex items-center justify-center bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold rounded-xl transition shadow-sm">Unpublish</button>
      <button onClick={() => run("featured")} className="h-9 px-3.5 inline-flex items-center justify-center bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl transition shadow-sm">Feature</button>
      <button onClick={() => run("delete")} className="h-9 px-3.5 inline-flex items-center justify-center bg-gray-700 hover:bg-gray-800 text-white text-xs font-extrabold rounded-xl transition shadow-sm">Delete</button>
      <span className="text-[10px] text-gray-400 ml-auto">Select rows then choose an action</span>
    </div>
  );
}
