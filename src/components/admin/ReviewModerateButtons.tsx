"use client";

import { useTransition } from "react";
import { moderateReviewAction } from "@/features/admin/crud";

export default function ReviewModerateButtons({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex gap-2">
      {status !== "approved" && (
        <button disabled={pending} onClick={() => startTransition(() => { void moderateReviewAction(id, "approved"); })} className="px-3 py-1.5 bg-emerald-600 text-white text-[11px] font-extrabold rounded-lg disabled:opacity-50">Approve</button>
      )}
      {status !== "rejected" && (
        <button disabled={pending} onClick={() => startTransition(() => { void moderateReviewAction(id, "rejected"); })} className="px-3 py-1.5 bg-red-600 text-white text-[11px] font-extrabold rounded-lg disabled:opacity-50">Reject</button>
      )}
    </div>
  );
}
