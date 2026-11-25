"use client";

import { useState } from "react";

export default function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  const current = images[idx] ?? images[0];

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 md:gap-4">
      {images.length > 1 && (
        <div className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar md:overflow-y-auto md:w-20 lg:w-24 shrink-0 md:max-h-[480px]">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`shrink-0 w-16 h-16 md:w-full md:h-auto md:aspect-square p-1 rounded-xl border transition ${
                idx === i ? "border-brand-red bg-white" : "border-brand-border bg-brand-surface hover:border-brand-graphite"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={`${title} ${i + 1}`} className="w-full h-full object-cover rounded-lg" />
            </button>
          ))}
        </div>
      )}
      <div
        className="flex-1 bg-brand-surface border border-brand-border rounded-3xl relative overflow-hidden"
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
        <div className="w-full h-[300px] sm:h-[380px] lg:h-[480px] overflow-hidden relative p-4 sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current}
            alt={title}
            className="w-full h-full object-contain transition-transform duration-200"
            style={zoom ? { transform: "scale(1.8)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined}
          />
        </div>
      </div>
    </div>
  );
}
