"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Play, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { isVideoUrl } from "@/lib/utils";

export default function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [unmuted, setUnmuted] = useState(false);
  const [moreCount, setMoreCount] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const current = images[idx] ?? images[0];
  const currentIsVideo = isVideoUrl(current);

  const pick = (i: number) => {
    const next = (i + images.length) % images.length;
    setIdx(next);
    setUnmuted(false);
    // Keep the active thumbnail inside the strip's scroll window.
    const strip = stripRef.current;
    const thumb = strip?.children[next] as HTMLElement | undefined;
    if (strip && thumb) {
      const horizontal = strip.scrollWidth > strip.clientWidth;
      if (horizontal) strip.scrollTo({ left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2, behavior: "smooth" });
      else strip.scrollTo({ top: thumb.offsetTop - strip.clientHeight / 2 + thumb.clientHeight / 2, behavior: "smooth" });
    }
  };

  // Hint: count how many thumbnails sit beyond the visible edge of the strip.
  const updateMore = () => {
    const strip = stripRef.current;
    if (!strip) return;
    const horizontal = strip.scrollWidth > strip.clientWidth;
    let hidden = 0;
    for (const el of Array.from(strip.children) as HTMLElement[]) {
      const pastEnd = horizontal
        ? el.offsetLeft + el.offsetWidth > strip.scrollLeft + strip.clientWidth + 8
        : el.offsetTop + el.offsetHeight > strip.scrollTop + strip.clientHeight + 8;
      if (pastEnd) hidden++;
    }
    setMoreCount(hidden);
  };

  useEffect(() => {
    updateMore();
    window.addEventListener("resize", updateMore);
    return () => window.removeEventListener("resize", updateMore);
  }, [images.length]);

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 md:gap-4">
      {images.length > 1 && (
        <div className="relative shrink-0 md:w-20 lg:w-24">
          <div
            ref={stripRef}
            onScroll={updateMore}
            className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar md:overflow-y-auto md:max-h-[480px] md:pr-0"
          >
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => pick(i)}
                className={`shrink-0 w-16 h-16 md:w-full md:h-auto md:aspect-square p-1 rounded-xl border transition ${
                  idx === i ? "border-brand-red bg-white" : "border-brand-border bg-brand-surface hover:border-brand-graphite"
                }`}
              >
                <span className="relative block w-full h-full overflow-hidden rounded-lg">
                  {isVideoUrl(img) ? (
                    <>
                      <video src={img} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <Play className="w-5 h-5 text-white fill-white" />
                      </span>
                    </>
                  ) : (
                    <Image src={img} alt={`${title} ${i + 1}`} fill sizes="96px" className="object-cover" />
                  )}
                </span>
              </button>
            ))}
          </div>
          {moreCount > 0 && (
            <button
              type="button"
              onClick={() => {
                const strip = stripRef.current;
                if (!strip) return;
                const horizontal = strip.scrollWidth > strip.clientWidth;
                strip.scrollBy({ left: horizontal ? 180 : 0, top: horizontal ? 0 : 180, behavior: "smooth" });
              }}
              className="absolute z-10 flex items-center justify-center gap-1 text-[10px] font-extrabold text-brand-graphite
                right-0 top-0 bottom-0 w-9 bg-gradient-to-l from-white via-white/80 to-transparent
                md:inset-x-0 md:bottom-0 md:top-auto md:w-auto md:h-8 md:bg-gradient-to-t"
              aria-label={`${moreCount} more photos`}
            >
              <span className="md:hidden">+{moreCount}</span>
              <span className="hidden md:flex items-center gap-0.5">+{moreCount} <ChevronDown className="w-3 h-3" /></span>
            </button>
          )}
        </div>
      )}
      <div
        className="flex-1 bg-brand-surface border border-brand-border rounded-3xl relative overflow-hidden"
        onMouseMove={(e) => {
          if (!zoom || currentIsVideo) return;
          const r = e.currentTarget.getBoundingClientRect();
          setPos({
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          });
        }}
        onClick={() => !currentIsVideo && setZoom((z) => !z)}
        onMouseLeave={() => setZoom(false)}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) pick(dx < 0 ? idx + 1 : idx - 1);
        }}
      >
        <div className={`w-full h-[300px] sm:h-[380px] lg:h-[480px] overflow-hidden relative p-4 sm:p-6 ${currentIsVideo ? "" : zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}>
          <div className="relative w-full h-full">
            {currentIsVideo ? (
              <video
                key={current}
                src={current}
                muted={!unmuted}
                autoPlay
                loop
                playsInline
                onClick={() => setUnmuted((u) => !u)}
                className="absolute inset-0 w-full h-full object-contain cursor-pointer"
              />
            ) : (
              <Image
                src={current}
                alt={title}
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                quality={85}
                priority
                className="object-contain transition-transform duration-200"
                style={zoom ? { transform: "scale(1.8)", transformOrigin: `${pos.x}% ${pos.y}%` } : undefined}
              />
            )}
          </div>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => pick(idx - 1)}
                aria-label="Previous photo"
                className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-brand-border shadow-md items-center justify-center text-brand-graphite transition hover:scale-105"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => pick(idx + 1)}
                aria-label="Next photo"
                className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-brand-border shadow-md items-center justify-center text-brand-graphite transition hover:scale-105"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span className="absolute bottom-4 left-4 px-2 py-1 rounded-lg bg-black/50 text-white text-[10px] font-extrabold backdrop-blur-sm">
                {idx + 1} / {images.length}
              </span>
            </>
          )}

          {currentIsVideo && (
            <button
              type="button"
              onClick={() => setUnmuted((u) => !u)}
              className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-black/55 text-white text-sm flex items-center justify-center backdrop-blur-sm"
              aria-label={unmuted ? "Mute video" : "Unmute video"}
            >
              {unmuted ? "🔊" : "🔇"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
