"use client";

import { useEffect, useRef, useState } from "react";

// Clean video card — autoplays muted on loop, tap to unmute (shows a
// progress bar while sound is on). No text overlays.
export default function ReelVideo({ src, poster, title }: { src: string; poster?: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [unmuted, setUnmuted] = useState(false);

  // Play only while the card is on screen — autoplay requires muted + playsInline
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.4) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: [0, 0.4, 1] },
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setUnmuted(!v.muted);
    if (!v.muted) v.play().catch(() => {});
  };

  return (
    <div
      className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden bg-brand-graphite cursor-pointer"
      onClick={toggle}
      role="button"
      aria-label={unmuted ? `Mute ${title}` : `Play ${title} with sound`}
    >
      <video
        ref={ref}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="w-full h-full object-cover pointer-events-none"
      />
    </div>
  );
}
