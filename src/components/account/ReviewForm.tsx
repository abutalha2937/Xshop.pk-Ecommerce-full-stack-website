"use client";

import { useState } from "react";
import { submitReviewAction } from "@/features/reviews/actions";
import { Star } from "lucide-react";

export default function ReviewForm({ productId, defaultName }: { productId: string; defaultName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(fd: FormData) {
    setBusy(true); setMsg(null);
    const r = await submitReviewAction({
      productId,
      name: defaultName,
      rating,
      title: String(fd.get("title") ?? "") || undefined,
      comment: String(fd.get("comment") ?? ""),
    });
    setBusy(false);
    setMsg({ ok: r.ok, text: r.ok ? "Review submitted — it'll appear after moderation." : (r.error ?? "Failed") });
    if (r.ok) setOpen(false);
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="mt-1.5 px-3 py-1.5 bg-brand-graphite text-white text-[10px] font-extrabold rounded-lg hover:bg-brand-red transition">Write a Review</button>;
  }

  return (
    <form action={submit} className="mt-2 space-y-2">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <button key={s} type="button" onClick={() => setRating(s)}>
            <Star className={`w-5 h-5 ${s <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
          </button>
        ))}
      </div>
      <input name="title" placeholder="Review title (optional)" className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-xs" />
      <textarea name="comment" required rows={2} placeholder="How was the product?" className="w-full px-3 py-2 bg-white border border-brand-border rounded-lg text-xs" />
      <div className="flex items-center gap-2">
        <button disabled={busy} className="px-4 py-2 bg-brand-graphite text-white text-[11px] font-extrabold rounded-lg disabled:opacity-50">{busy ? "Sending…" : "Submit"}</button>
        <button type="button" onClick={() => setOpen(false)} className="text-[11px] text-gray-400 hover:underline">Cancel</button>
        {msg && <span className={`text-[11px] font-bold ${msg.ok ? "text-emerald-600" : "text-brand-red"}`}>{msg.text}</span>}
      </div>
    </form>
  );
}
