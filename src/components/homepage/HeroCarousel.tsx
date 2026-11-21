"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Truck, BadgeCheck } from "lucide-react";

export type HeroSlideData = {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image: string | null;
  priceTag: string | null;
  itemLabel: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  productSlug: string | null;
};

const TRUST = [
  { icon: Truck, label: "24–48h Delivery" },
  { icon: ShieldCheck, label: "7-Day Easy Return" },
  { icon: BadgeCheck, label: "100% Original" },
];

export default function HeroCarousel({ slides }: { slides: HeroSlideData[] }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const next = useCallback(() => setIdx((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setIdx((i) => (i - 1 + count) % count), [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [count, paused, next]);

  if (!slides.length) return null;

  return (
    <section
      className="w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden bg-brand-graphite min-h-[480px] sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[72vh]">
        {slides.map((slide, i) => {
          const active = i === idx;
          const href = slide.productSlug ? `/product/${slide.productSlug}` : slide.ctaLink || "/shop";
          return (
            <div
              key={slide.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}
            >
              {/* Background image */}
              {slide.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.image}
                  alt={slide.itemLabel ?? slide.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              {/* Legibility gradients */}
              <div className="absolute inset-0 bg-gradient-to-r from-brand-graphite via-brand-graphite/85 to-brand-graphite/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-graphite/70 via-transparent to-brand-graphite/20" />

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col justify-center px-5 sm:px-8 lg:px-16 xl:px-24 py-14 max-w-3xl">
                {slide.eyebrow && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm w-fit mb-5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
                    <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.18em] uppercase text-white/90">{slide.eyebrow}</span>
                  </div>
                )}
                <h1
                  className="font-display font-extrabold text-white leading-[1.05] text-3xl sm:text-5xl lg:text-[3.4rem] hero-headline"
                  dangerouslySetInnerHTML={{ __html: slide.title }}
                />
                {slide.subtitle && (
                  <p className="mt-4 text-sm sm:text-base lg:text-lg text-white/70 max-w-xl leading-relaxed">{slide.subtitle}</p>
                )}
                <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    href={href}
                    className="px-7 py-4 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-sm rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-brand-red/30"
                  >
                    <span>{slide.ctaText || "Shop Now"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/track-order"
                    className="px-6 py-4 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm rounded-2xl transition backdrop-blur-sm flex items-center justify-center"
                  >
                    Track Order
                  </Link>
                </div>

                {/* Trust row */}
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
                  {TRUST.map((t) => (
                    <span key={t.label} className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-white/70">
                      <t.icon className="w-3.5 h-3.5 text-brand-red" /> {t.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Floating product chip (bottom-right) */}
              <Link
                href={href}
                className="absolute z-10 right-6 sm:right-10 bottom-16 sm:bottom-20 hidden sm:flex items-center gap-3 pl-3 pr-4 py-3 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md hover:bg-white/20 transition group"
              >
                {slide.priceTag && (
                  <span className="px-2.5 py-1 rounded-lg bg-brand-red text-white text-[10px] font-extrabold whitespace-nowrap">{slide.priceTag}</span>
                )}
                <span className="text-xs font-extrabold text-white max-w-[140px] leading-tight">{slide.itemLabel ?? slide.title}</span>
                <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          );
        })}

        {/* Arrows */}
        {count > 1 && (
          <>
            <button
              onClick={prev}
              aria-label="Previous slide"
              className="absolute z-20 left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 backdrop-blur-md text-white flex items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              aria-label="Next slide"
              className="absolute z-20 right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 backdrop-blur-md text-white flex items-center justify-center transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Dots + counter */}
        {count > 1 && (
          <div className="absolute z-20 bottom-5 left-6 sm:left-10 flex items-center gap-3">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIdx(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === i ? "w-8 bg-brand-red" : "w-3 bg-white/40 hover:bg-white/70"}`}
              />
            ))}
            <span className="text-[10px] font-extrabold text-white/60 tracking-widest ml-1">
              {String(idx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
