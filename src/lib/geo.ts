import type { NextRequest } from "next/server";

// Geo lookup for visitor sessions. Prefers edge/platform headers that are
// already populated by the host (Cloudflare, Vercel, CloudFront, App Engine)
// — zero latency, no dependency. When absent and the client IP is public,
// falls back to a single ip-api.com lookup (free, no key, per-session only).
// Private/localhost IPs and lookup failures return nulls — never invented data.

export type Geo = { country: string | null; city: string | null };

const PRIVATE = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1|localhost|fc|fd|fe80)/i;

export async function geoForRequest(req: NextRequest): Promise<Geo> {
  const h = req.headers;
  const country =
    h.get("cf-ipcountry") ||
    h.get("x-vercel-ip-country") ||
    h.get("cloudfront-viewer-country") ||
    h.get("x-appengine-country");
  const cityRaw =
    h.get("cf-ipcity") ||
    h.get("x-vercel-ip-city") ||
    h.get("cloudfront-viewer-city") ||
    h.get("x-appengine-city");
  let city: string | null = cityRaw;
  try { city = cityRaw ? decodeURIComponent(cityRaw) : null; } catch { /* keep raw */ }
  if (country || city) return { country: country || null, city };

  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "";
  if (!ip || PRIVATE.test(ip)) return { country: null, city: null };

  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city`, {
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    const j = (await res.json()) as { status?: string; country?: string; city?: string };
    if (j.status === "success") return { country: j.country ?? null, city: j.city ?? null };
  } catch { /* geo is best-effort */ }
  return { country: null, city: null };
}
