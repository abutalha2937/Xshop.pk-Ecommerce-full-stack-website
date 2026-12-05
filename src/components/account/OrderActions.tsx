"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buyAgainAction, requestCancelAction } from "@/features/account/actions";
import { ShoppingCart, XCircle, RotateCcw, Truck } from "lucide-react";

export default function OrderActions({
  orderId, orderNumber, orderStatus, canCancel, trackUrl,
}: {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  canCancel: boolean;
  trackUrl: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState("");

  async function buyAgain() {
    setBusy("buy"); setMsg(null);
    const r = await buyAgainAction(orderId);
    setBusy(null);
    if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Failed" }); return; }
    const d = r.data as { added: number; skipped: string[] } | undefined;
    if (d?.skipped?.length) {
      setMsg({ ok: true, text: `Added ${d.added} item(s). Unavailable: ${d.skipped.join(", ")}` });
      setTimeout(() => router.push("/cart"), 1600);
    } else {
      router.push("/cart");
    }
  }

  async function cancel() {
    setBusy("cancel"); setMsg(null);
    const r = await requestCancelAction(orderId, reason);
    setBusy(null); setShowCancel(false);
    if (!r.ok) { setMsg({ ok: false, text: r.error ?? "Failed" }); return; }
    setMsg({ ok: true, text: (r.data as { requested?: boolean })?.requested ? "Cancellation request sent — our team will review it" : "Order cancelled" });
    router.refresh();
  }

  const isDelivered = orderStatus === "delivered";

  return (
    <div className="bg-white border border-brand-border rounded-3xl p-5 space-y-2.5">
      <h3 className="font-extrabold text-sm mb-1">Actions</h3>

      <a href={trackUrl} className="w-full py-2.5 bg-brand-graphite hover:bg-brand-red text-white text-xs font-extrabold rounded-xl transition flex items-center justify-center gap-1.5">
        <Truck className="w-3.5 h-3.5" /> Track Parcel
      </a>

      <button onClick={buyAgain} disabled={!!busy} className="w-full py-2.5 bg-brand-surface border border-brand-border hover:border-brand-red text-xs font-extrabold rounded-xl transition flex items-center justify-center gap-1.5 disabled:opacity-50">
        <ShoppingCart className="w-3.5 h-3.5" /> {busy === "buy" ? "Adding…" : "Buy Again"}
      </button>

      {isDelivered && (
        <a href="/account/returns" className="w-full py-2.5 bg-brand-surface border border-brand-border hover:border-brand-red text-xs font-extrabold rounded-xl transition flex items-center justify-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> Request Return
        </a>
      )}

      {canCancel && !showCancel && (
        <button onClick={() => setShowCancel(true)} className="w-full py-2.5 bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 text-xs font-extrabold rounded-xl transition flex items-center justify-center gap-1.5">
          <XCircle className="w-3.5 h-3.5" /> Cancel Order
        </button>
      )}

      {showCancel && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl space-y-2.5">
          <p className="text-[11px] font-bold text-red-700">Cancel order {orderNumber}?</p>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            rows={2}
            className="w-full px-3 py-2 bg-white border border-red-200 rounded-lg text-xs"
          />
          <div className="flex gap-2">
            <button onClick={cancel} disabled={busy === "cancel"} className="flex-1 py-2 bg-red-600 text-white text-xs font-extrabold rounded-lg disabled:opacity-50">
              {busy === "cancel" ? "Cancelling…" : "Confirm Cancel"}
            </button>
            <button onClick={() => setShowCancel(false)} className="px-3 py-2 text-[11px] text-gray-500 hover:underline">Keep order</button>
          </div>
        </div>
      )}

      {msg && <p className={`text-[11px] font-bold ${msg.ok ? "text-emerald-600" : "text-brand-red"}`}>{msg.text}</p>}
    </div>
  );
}
