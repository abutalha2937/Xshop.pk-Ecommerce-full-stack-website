"use client";

import { useEffect } from "react";

// Captures marketing attribution on the first landing and stores it in cookies
// for 90 days. Checkout reads these and stamps them onto the order.

const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "ttclid"] as const;
const COOKIE = "xshop_attr";
const DAYS = 90;

function read(): Record<string, string> {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
    return m ? JSON.parse(decodeURIComponent(m[1])) : {};
  } catch {
    return {};
  }
}

export default function UtmCapture() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const attr = read();
    let changed = false;

    for (const k of KEYS) {
      const v = url.searchParams.get(k);
      if (v && attr[k] !== v) { attr[k] = v; changed = true; }
    }
    // First-touch: snapshot the very first campaign values — never overwritten.
    // Plain keys above act as last-touch (updated on every campaign arrival).
    if (changed && !attr.first_utm_source && attr.utm_source) {
      attr.first_utm_source = attr.utm_source;
      attr.first_utm_medium = attr.utm_medium;
      attr.first_utm_campaign = attr.utm_campaign;
    }
    // Mirror as last_* so checkout can stamp both touches onto the order.
    if (attr.utm_source) {
      attr.last_utm_source = attr.utm_source;
      attr.last_utm_medium = attr.utm_medium;
      attr.last_utm_campaign = attr.utm_campaign;
    }
    // First-touch landing page + referrer — only set once
    if (!attr.landingPage) { attr.landingPage = url.pathname + url.search; changed = true; }
    if (!attr.referrer && document.referrer) { attr.referrer = document.referrer.slice(0, 500); changed = true; }

    if (changed) {
      const exp = new Date(Date.now() + DAYS * 86400000).toUTCString();
      document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(attr))}; path=/; expires=${exp}; samesite=lax`;
    }
  }, []);

  return null;
}
