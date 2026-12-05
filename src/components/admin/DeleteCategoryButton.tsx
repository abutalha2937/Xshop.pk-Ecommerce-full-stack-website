"use client";

import { useTransition } from "react";
import { deleteCategoryAction } from "@/features/admin/crud";

export default function DeleteCategoryButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm(`Delete "${name}"? This cannot be undone.`))
          startTransition(async () => {
            const res = await deleteCategoryAction(id);
            if (!res.ok) alert(res.error);
          });
      }}
      className="px-2.5 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg font-bold disabled:opacity-50"
    >
      {pending ? "…" : "Delete"}
    </button>
  );
}
