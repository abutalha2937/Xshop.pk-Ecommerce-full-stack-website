"use client";

import { useState } from "react";
import { Truck, ShieldCheck, Banknote, Package } from "lucide-react";

export default function DeliveryBox({ cities }: { cities: { name: string; days: string | null; courier: string | null }[] }) {
  const [city, setCity] = useState(cities[0]?.name ?? "");
  const info = cities.find((c) => c.name === city);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      <div className="p-3 rounded-2xl bg-brand-surface border border-brand-border text-center">
        <Truck className="w-5 h-5 text-brand-red mb-1.5 mx-auto" />
        <p className="text-[11px] font-extrabold leading-tight">Delivery Estimate</p>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1.5 w-full px-2 py-1.5 bg-white border border-brand-border rounded-lg text-[11px] font-semibold"
        >
          {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
        {info && (
          <p className="text-[10px] text-gray-500 mt-1 leading-tight">
            {info.days ?? "2–4 working days"} via {info.courier ?? "national courier"}
          </p>
        )}
      </div>
      <div className="p-3 rounded-2xl bg-brand-surface border border-brand-border text-center">
        <ShieldCheck className="w-5 h-5 text-brand-red mb-1.5 mx-auto" />
        <p className="text-[11px] font-extrabold leading-tight">7-Day Warranty</p>
        <p className="text-[10px] text-gray-500 mt-1 leading-tight">Free replacement for damaged items</p>
      </div>
      <div className="p-3 rounded-2xl bg-brand-surface border border-brand-border text-center">
        <Banknote className="w-5 h-5 text-brand-red mb-1.5 mx-auto" />
        <p className="text-[11px] font-extrabold leading-tight">Cash on Delivery</p>
        <p className="text-[10px] text-gray-500 mt-1 leading-tight">Pay when your order arrives</p>
      </div>
      <div className="p-3 rounded-2xl bg-brand-surface border border-brand-border text-center">
        <Package className="w-5 h-5 text-brand-red mb-1.5 mx-auto" />
        <p className="text-[11px] font-extrabold leading-tight">100% Original</p>
        <p className="text-[10px] text-gray-500 mt-1 leading-tight">Certified genuine products</p>
      </div>
    </div>
  );
}
