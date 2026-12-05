"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Consent management — non-essential (marketing) tracking only fires after an
// explicit "Accept". "Decline" keeps first-party store analytics but blocks all
// pixel/CAPI forwarding server-side too.

function getConsent(): string | null {
  const m = document.cookie.match(/(?:^|; )xshop_consent=([^;]*)/);
  return m?.[1] === "granted" || m?.[1] === "denied" ? m[1] : null;
}

function setConsent(v: "granted" | "denied") {
  const exp = new Date(Date.now() + 365 * 86400000).toUTCString();
  document.cookie = `xshop_consent=${v}; path=/; expires=${exp}; samesite=lax`;
}

export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(getConsent() === null);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4">
      <div className="mx-auto max-w-3xl bg-white border border-brand-border rounded-2xl shadow-2xl p-4 sm:p-5">
        <p className="text-xs sm:text-sm font-bold text-brand-ink">We value your privacy</p>
        <p className="text-[11px] sm:text-xs text-gray-500 mt-1">
          We use cookies for essential site features and, with your permission, for analytics and marketing measurement.
          You can decline marketing cookies — the store will still work normally. See our{" "}
          <Link href="/policies/privacy" className="underline font-semibold">privacy policy</Link>.
        </p>
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => { setConsent("granted"); setShow(false); }}
            className="px-5 py-2.5 bg-brand-red hover:bg-brand-red-hover text-white text-xs font-extrabold rounded-xl transition"
          >
            Accept
          </button>
          <button
            onClick={() => { setConsent("denied"); setShow(false); }}
            className="px-5 py-2.5 bg-white border border-brand-border hover:border-brand-graphite text-xs font-extrabold rounded-xl transition"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
