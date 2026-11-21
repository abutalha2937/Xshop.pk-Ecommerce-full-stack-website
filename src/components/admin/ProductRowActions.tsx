"use client";

import Link from "next/link";
import { useTransition } from "react";
import { duplicateProductAction } from "@/features/admin/products";

export default function ProductRowActions({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex gap-1.5">
      <Link href={`/admin/products/${id}`} className="px-2.5 py-1.5 bg-brand-surface border border-brand-border rounded-lg font-bold hover:border-brand-graphite">Edit</Link>
      <button
        disabled={pending}
        onClick={() => startTransition(() => { void duplicateProductAction(id); })}
        className="px-2.5 py-1.5 bg-brand-surface border border-brand-border rounded-lg font-bold hover:border-brand-graphite disabled:opacity-50"
      >
        {pending ? "…" : "Copy"}
      </button>
    </div>
  );
}
