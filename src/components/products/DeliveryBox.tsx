"use client";

import { useState } from "react";
import { Truck, ShieldCheck, Banknote, Package } from "lucide-react";

export default function DeliveryBox({ cities }: { cities: { name: string; days: string | null; courier: string | null }[] }) {
  const [city, setCity] = useState(cities[0]?.name ?? "");
  const info = cities.find((c) => c.name === city);

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="p-4 rounded-2xl bg-brand-surface border border-brand-border">
        <Truck className="w-5 h-5 text-brand-red mb-2" />
        <p className="text-xs font-extrabold">Delivery Estimate</p>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-2 w-full px-2.5 py-2 bg-white border border-brand-border rounded-lg text-xs font-semibold"
        >
          {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
        {info && (
          <p className="text-[11px] text-gray-500 mt-1.5">
            {info.days ?? "2–4 working days"} via {info.courier ?? "national courier"}
          </p>
        )}
      </div>
      <div className="p-4 rounded-2xl bg-brand-surface border border-brand-border">
        <ShieldCheck className="w-5 h-5 text-brand-red mb-2" />
        <p className="text-xs font-extrabold">7-Day Warranty</p>
        <p className="text-[11px] text-gray-500 mt-1.5">Free replacement for damaged or defective items</p>
      </div>
      <div className="p-4 rounded-2xl bg-brand-surface border border-brand-border">
        <Banknote className="w-5 h-5 text-brand-red mb-2" />
        <p className="text-xs font-extrabold">Cash on Delivery</p>
        <p className="text-[11px] text-gray-500 mt-1.5">Pay cash when your order arrives</p>
      </div>
      <div className="p-4 rounded-2xl bg-brand-surface border border-brand-border">
        <Package className="w-5 h-5 text-brand-red mb-2" />
        <p className="text-xs font-extrabold">100% Original</p>
        <p className="text-[11px] text-gray-500 mt-1.5">Certified genuine products only</p>
      </div>
    </div>
  );
}
