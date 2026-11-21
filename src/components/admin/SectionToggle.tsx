"use client";

import { useTransition } from "react";
import { toggleHomepageSectionAction } from "@/features/admin/crud";

export default function SectionToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => { void toggleHomepageSectionAction(id); })}
      className={`relative w-11 h-6 rounded-full transition ${active ? "bg-emerald-500" : "bg-gray-300"} disabled:opacity-50`}
    >
      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${active ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
