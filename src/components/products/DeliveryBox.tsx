"use client";

import { useState } from "react";
import { Truck, ShieldCheck, Banknote, Package } from "lucide-react";

export default function DeliveryBox({ cities }: { cities: { name: string; days: string | null; courier: string | null }[] }) {
  const [city, setCity] = useState(cities[0]?.name ?? "");
  const info = cities.find((c) => c.name === city);

  const cell = "p-2 rounded-xl bg-brand-surface border border-brand-border text-center";
  const icon = "w-4 h-4 text-brand-red mb-0.5 mx-auto";
  const title = "text-[10px] font-extrabold leading-tight";
  const sub = "text-[9px] text-gray-500 mt-0.5 leading-tight hidden sm:block";

  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
      <div className={cell}>
        <Truck className={icon} />
        <p className={title}>Delivery</p>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1 w-full px-1.5 py-1 bg-white border border-brand-border rounded-lg text-[10px] font-semibold"
        >
          {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
        {info && (
          <p className={sub}>
            {info.days ?? "2–4 working days"} via {info.courier ?? "national courier"}
          </p>
        )}
      </div>
      <div className={cell}>
        <ShieldCheck className={icon} />
        <p className={title}>7-Day Warranty</p>
        <p className={sub}>Free replacement for damaged items</p>
      </div>
      <div className={cell}>
        <Banknote className={icon} />
        <p className={title}>Cash on Delivery</p>
        <p className={sub}>Pay when your order arrives</p>
      </div>
      <div className={cell}>
        <Package className={icon} />
        <p className={title}>100% Original</p>
        <p className={sub}>Certified genuine products</p>
      </div>
    </div>
  );
}
