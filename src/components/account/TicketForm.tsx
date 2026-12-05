"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createTicketAction } from "@/features/account/actions";

const CATEGORIES = [
  { value: "order", label: "Order issue" },
  { value: "payment", label: "Payment" },
  { value: "delivery", label: "Delivery" },
  { value: "product", label: "Product question" },
  { value: "return", label: "Return / exchange" },
  { value: "general", label: "Other" },
];
const inputCls = "w-full px-3.5 py-2.5 bg-brand-surface border border-brand-border rounded-xl text-sm";

export default function TicketForm({ orders }: { orders: { id: string; orderNumber: string }[] }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (_p: unknown, fd: FormData) => {
    const r = await createTicketAction(_p, fd);
    if (r.ok) {
      const d = r.data as { ticketId?: string } | undefined;
      if (d?.ticketId) router.push(`/account/support/${d.ticketId}`);
    }
    return r;
  }, null);

  return (
    <form action={action} className="grid sm:grid-cols-2 gap-3">
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Category</label>
        <select name="category" className={inputCls + " mt-1"}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Related Order (optional)</label>
        <select name="orderId" className={inputCls + " mt-1"}>
          <option value="">None</option>
          {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Subject *</label>
        <input name="subject" required minLength={5} placeholder="Brief summary of the issue" className={inputCls + " mt-1"} />
      </div>
      <div className="sm:col-span-2">
        <label className="text-[10px] font-extrabold uppercase text-gray-500">Message *</label>
        <textarea name="body" required minLength={10} rows={3} placeholder="Describe your issue in detail…" className={inputCls + " mt-1"} />
      </div>
      {state && !state.ok && <p className="sm:col-span-2 text-xs font-bold text-brand-red">{state.error}</p>}
      <button disabled={pending} className="sm:col-span-2 py-3 bg-brand-graphite hover:bg-brand-red text-white text-sm font-extrabold rounded-xl transition disabled:opacity-60">
        {pending ? "Submitting…" : "Submit Ticket"}
      </button>
    </form>
  );
}
