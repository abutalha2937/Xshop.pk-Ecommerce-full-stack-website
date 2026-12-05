"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Truck, BadgeCheck } from "lucide-react";
import { sanitizeHtml } from "@/lib/sanitize";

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

  // Swipe/drag — pointer events cover touch, mouse and pen on every device
  const dragX = useRef<number | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    dragX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (dragX.current === null) return;
    const dx = e.clientX - dragX.current;
    if (Math.abs(dx) > 30) (dx < 0 ? next : prev)();
    dragX.current = null;
  };
  const onPointerCancel = () => {
    dragX.current = null;
  };

  // Horizontal scroll (trackpad swipe / mouse tilt-wheel) on desktop
  const wheelAcc = useRef(0);
  const lastWheelNav = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    wheelAcc.current += e.deltaX;
    if (Date.now() - lastWheelNav.current < 600) return;
    if (Math.abs(wheelAcc.current) > 40) {
      (wheelAcc.current > 0 ? next : prev)();
      lastWheelNav.current = Date.now();
      wheelAcc.current = 0;
    }
  };

  if (!slides.length) return null;

  const arrowCls =
    "hidden sm:flex absolute z-30 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full " +
    "bg-brand-graphite/55 active:bg-brand-red hover:bg-brand-red border border-white/30 backdrop-blur-md " +
    "text-white items-center justify-center transition shadow-lg touch-manipulation";

  return (
    <section
      className="w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onWheel={onWheel}
    >
      <div className="relative overflow-hidden bg-brand-graphite min-h-[480px] sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[72vh] [touch-action:pan-y]">
        {slides.map((slide, i) => {
          const active = i === idx;
          const href = slide.productSlug ? `/product/${slide.productSlug}` : slide.ctaLink || "/shop";
          return (
            <div
              key={slide.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-500 ease-out ${active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}
            >
              {/* Background image */}
              {slide.image && (
                <Image
                  src={slide.image}
                  alt={slide.itemLabel ?? slide.title}
                  fill
                  sizes="100vw"
                  quality={85}
                  priority={i === 0}
                  className="object-cover"
                />
              )}
              {/* Legibility gradients */}
              <div className="absolute inset-0 bg-gradient-to-r from-brand-graphite/80 via-brand-graphite/45 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-graphite/60 via-transparent to-transparent" />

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
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(slide.title) }}
                />
                {slide.subtitle && (
                  <p className="mt-4 text-sm sm:text-base lg:text-lg text-white/70 max-w-xl leading-relaxed">{slide.subtitle}</p>
                )}
                <div className="mt-6 sm:mt-7 flex flex-row items-center gap-2.5 sm:gap-3">
                  <Link
                    href={href}
                    className="px-5 py-2.5 sm:px-7 sm:py-4 bg-brand-red hover:bg-brand-red-hover text-white font-extrabold text-xs sm:text-sm rounded-xl sm:rounded-2xl transition flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-brand-red/30"
                  >
                    <span>{slide.ctaText || "Shop Now"}</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </Link>
                  <Link
                    href="/track-order"
                    className="px-4 py-2.5 sm:px-6 sm:py-4 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm rounded-xl sm:rounded-2xl transition backdrop-blur-sm flex items-center justify-center"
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
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className={`${arrowCls} left-4`}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className={`${arrowCls} right-4`}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Dots + counter */}
        {count > 1 && (
          <div className="absolute z-20 bottom-5 left-6 sm:left-10 flex items-center gap-3">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Slide ${i + 1}`}
                className="p-1.5 -m-0.5 touch-manipulation"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-300 ${idx === i ? "w-8 bg-brand-red" : "w-3 bg-white/40"}`} />
              </button>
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
