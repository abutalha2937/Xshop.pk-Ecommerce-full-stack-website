"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TrackOrderForm({ initialOrder, initialPhone }: { initialOrder: string; initialPhone: string }) {
  const router = useRouter();
  const [order, setOrder] = useState(initialOrder);
  const [phone, setPhone] = useState(initialPhone);

  return (
    <form
      className="bg-brand-surface border border-brand-border rounded-3xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/track-order?order=${encodeURIComponent(order.trim().toUpperCase())}&phone=${encodeURIComponent(phone.trim())}`);
      }}
    >
      <div className="sm:col-span-5">
        <input value={order} onChange={(e) => setOrder(e.target.value)} required placeholder="Order ID (e.g. XSP-12345)" className="w-full px-4 py-3 bg-white border border-brand-border rounded-xl text-sm font-extrabold uppercase" />
      </div>
      <div className="sm:col-span-5">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} required type="tel" placeholder="Phone used at checkout (03XX...)" className="w-full px-4 py-3 bg-white border border-brand-border rounded-xl text-sm font-bold" />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="w-full py-3 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-xl transition">Track</button>
      </div>
    </form>
  );
}
