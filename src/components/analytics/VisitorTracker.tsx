"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackPageView, trackHeartbeat, getSessionIds } from "@/lib/analytics";

// Fires a PageView on every navigation and a heartbeat every 45s while the tab
// is visible — drives the live-visitor dashboard. First-party only.
export default function VisitorTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    getSessionIds(); // ensure cookies exist on first paint
    if (last.current !== pathname) {
      last.current = pathname;
      trackPageView(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    const beat = () => { if (document.visibilityState === "visible") trackHeartbeat(); };
    const t = setInterval(beat, 45_000);
    return () => clearInterval(t);
  }, []);

  return null;
}
