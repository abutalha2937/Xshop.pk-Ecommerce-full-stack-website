"use client";

import { useTransition } from "react";
import { deleteCouponAction } from "@/features/admin/crud";

export default function CouponDeleteButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button disabled={pending} onClick={() => { if (confirm("Delete this coupon?")) startTransition(() => { void deleteCouponAction(id); }); }} className="px-2.5 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg font-bold disabled:opacity-50">
      {pending ? "…" : "Delete"}
    </button>
  );
}
