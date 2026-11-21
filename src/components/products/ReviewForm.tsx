"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitReviewAction } from "@/features/reviews/actions";

export default function ReviewForm({ productId }: { productId: string }) {
  const [rating, setRating] = useState(5);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <form
      className="bg-brand-surface border border-brand-border rounded-2xl p-5 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const res = await submitReviewAction({
            productId,
            name: String(fd.get("name") ?? ""),
            rating,
            title: String(fd.get("title") ?? ""),
            comment: String(fd.get("comment") ?? ""),
          });
          setMsg(res.ok ? "Thanks! Your review is awaiting moderation." : res.error ?? "Failed");
          if (res.ok) router.refresh();
        });
      }}
    >
      <h3 className="font-extrabold text-sm">Write a Review</h3>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? "text-amber-400" : "text-gray-300"}`}>★</button>
        ))}
      </div>
      <input name="name" required placeholder="Your name" className="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm" />
      <input name="title" placeholder="Review title (optional)" className="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm" />
      <textarea name="comment" required rows={3} placeholder="Share your experience..." className="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm" />
      {msg && <p className="text-xs font-bold text-emerald-600">{msg}</p>}
      <button disabled={pending} className="px-5 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl disabled:opacity-60">
        {pending ? "Submitting…" : "Submit Review"}
      </button>
    </form>
  );
}
