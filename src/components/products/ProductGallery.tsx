"use client";

import { useState } from "react";

export default function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  const current = images[idx] ?? images[0];

  return (
    <div className="space-y-4">
      <div
        className="bg-brand-surface border border-brand-border rounded-3xl p-4 sm:p-6 relative overflow-hidden"
        onMouseMove={(e) => {
          if (!zoom) return;
          const r = e.currentTarget.getBoundingClientRect();
          setPos({
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          });
        }}
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
      >
        <div className="w-full h-72 sm:h-96 rounded-2xl overflow-hidden bg-white border border-brand-border relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-200"
            style={zoom ? { transform: "scale(1.8)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined}
          />
        </div>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`p-1.5 rounded-2xl border transition ${idx === i ? "border-brand-red bg-brand-graphite" : "border-brand-border bg-brand-surface hover:border-brand-graphite"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={`${title} ${i + 1}`} className="w-full h-14 sm:h-16 object-cover rounded-xl" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
