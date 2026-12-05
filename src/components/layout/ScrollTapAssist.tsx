"use client";

import { useEffect } from "react";

// Browsers suppress clicks while the page is scrolling — a tap during
// momentum only stops the scroll. This re-delivers the tap on the element
// under the finger when the scroll was slow enough that the user clearly
// meant to tap, while leaving fast-fling "tap to stop" behaviour intact.
export default function ScrollTapAssist() {
  useEffect(() => {
    let down: { x: number; y: number; t: number; el: Element | null } | null = null;
    let lastClickEl: Element | null = null;
    let lastClickT = 0;
    let lastScrollY = window.scrollY;
    let lastScrollT = performance.now();
    let velocity = 0; // px per ms

    const onScroll = () => {
      const now = performance.now();
      const dt = now - lastScrollT;
      if (dt > 0) velocity = Math.abs(window.scrollY - lastScrollY) / dt;
      lastScrollY = window.scrollY;
      lastScrollT = now;
    };

    const onClickCapture = (e: Event) => {
      lastClickEl = e.target as Element;
      lastClickT = performance.now();
    };

    const onPointerDown = (e: PointerEvent) => {
      down = e.pointerType === "mouse"
        ? null
        : { x: e.clientX, y: e.clientY, t: performance.now(), el: e.target as Element };
    };

    const onPointerUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || performance.now() - d.t > 400) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;

      const under = document.elementFromPoint(e.clientX, e.clientY);
      const target = ((under ?? d.el) as Element | null)?.closest?.(
        "a[href], button, [role='button'], [data-clickable]",
      ) as HTMLElement | null;
      if (!target) return;

      // If the real click never arrives (scroll suppressed it) and the page
      // wasn't flinging fast, dispatch the tap ourselves.
      setTimeout(() => {
        const delivered =
          lastClickEl &&
          performance.now() - lastClickT < 200 &&
          (lastClickEl === target || target.contains(lastClickEl) || lastClickEl.contains(target));
        if (!delivered && velocity < 0.6) target.click();
      }, 100);
    };

    const onPointerCancel = () => {
      down = null;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClickCapture, true);
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("pointercancel", onPointerCancel, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClickCapture, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerCancel);
    };
  }, []);

  return null;
}
