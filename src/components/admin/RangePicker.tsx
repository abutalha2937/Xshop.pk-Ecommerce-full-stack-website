"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function RangePicker({
  cookieName,
  options,
  current,
}: {
  cookieName: string;
  options: [string, string][];
  current: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex gap-2">
      {options.map(([k, l]) => (
        <button
          key={k}
          type="button"
          disabled={pending}
          onClick={() => {
            document.cookie = `${cookieName}=${encodeURIComponent(k)}; path=/; max-age=31536000; samesite=lax`;
            startTransition(() => router.refresh());
          }}
          className={`px-3 py-1.5 text-[11px] font-extrabold rounded-xl transition disabled:opacity-60 ${k === current ? "bg-brand-red text-white" : "bg-white border border-brand-border hover:border-brand-red"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
