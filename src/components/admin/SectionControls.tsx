"use client";

import { useTransition } from "react";
import { toggleHomepageSectionAction, reorderHomepageSectionAction } from "@/features/admin/crud";

export default function SectionControls({ id, active, first, last }: { id: string; active: boolean; first: boolean; last: boolean }) {
  const [pending, startTransition] = useTransition();
  const arrow = "w-6 h-6 flex items-center justify-center rounded-lg border border-brand-border text-[10px] font-extrabold disabled:opacity-30 hover:border-brand-red";
  return (
    <div className="flex items-center gap-1.5">
      <button disabled={pending || first} onClick={() => startTransition(() => { void reorderHomepageSectionAction(id, "up"); })} className={arrow} title="Move up">▲</button>
      <button disabled={pending || last} onClick={() => startTransition(() => { void reorderHomepageSectionAction(id, "down"); })} className={arrow} title="Move down">▼</button>
      <button
        disabled={pending}
        onClick={() => startTransition(() => { void toggleHomepageSectionAction(id); })}
        className={`relative w-11 h-6 rounded-full transition ${active ? "bg-emerald-500" : "bg-gray-300"} disabled:opacity-50`}
      >
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${active ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}
