"use client";

import { useEffect, useRef, useState } from "react";

// BEME-style product highlights strip: square feature cards in a row.
// Cards stagger-fade in on scroll and zoom slightly on hover.
export default function FeatureStrip({ images, title }: { images: string[]; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (images.length === 0) return null;

  return (
    <div ref={ref} className="mt-8">
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:overflow-visible">
        {images.map((src, i) => (
          <div
            key={src}
            className="group relative shrink-0 w-[72vw] sm:w-[46vw] lg:w-auto snap-start overflow-hidden rounded-2xl border border-brand-border bg-brand-surface transition-all duration-500 hover:shadow-xl"
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? "translateY(0)" : "translateY(24px)",
              transition: `opacity .5s ease ${i * 90}ms, transform .5s ease ${i * 90}ms, box-shadow .3s`,
            }}
          >
            <img
              src={src}
              alt={`${title} — highlight ${i + 1}`}
              className="w-full aspect-square object-cover animate-kburns"
              style={{ animationDuration: `${7 + i * 0.8}s` }}
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
