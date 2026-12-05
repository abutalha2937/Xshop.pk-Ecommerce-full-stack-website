import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CART_COOKIE, WISHLIST_COOKIE } from "@/lib/auth";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Admin panel lives on the `admin.` subdomain (admin.xshop.pk / admin.localhost).
// On that host, URLs are prefix-free: admin.xshop.pk/orders serves /admin/orders.
const FILE_EXT = /\.[a-z0-9]{1,8}$/i;
const PASSTHROUGH = ["/_next", "/api", "/uploads", "/favicon.ico"];

function adminRedirectTarget(request: NextRequest, host: string, port: string, path: string): string {
  const hostname = host.split(":")[0];
  const isLocal = hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".lvh.me") || /^\d+\.\d+\.\d+\.\d+$/.test(hostname);
  // lvh.me is a public-DNS wildcard → 127.0.0.1 — works in every browser,
  // unlike admin.localhost which only resolves in Chrome/Edge.
  const base = isLocal
    ? `admin.lvh.me${port ? `:${port}` : ""}`
    : `admin.${hostname.replace(/^www\./, "")}`;
  return `${request.nextUrl.protocol}//${base}${path}${request.nextUrl.search}`;
}

export function proxy(request: NextRequest) {
  const hostHeader = request.headers.get("host") ?? "";
  const [hostname, port] = hostHeader.split(":");
  const { pathname } = request.nextUrl;
  const isAdminHost = hostname.toLowerCase().startsWith("admin.");
  const passThrough = PASSTHROUGH.some((p) => pathname.startsWith(p)) || FILE_EXT.test(pathname);

  // ── Admin subdomain ─────────────────────────────────────────
  if (isAdminHost) {
    if (!passThrough) {
      // Keep URLs clean: /admin/x on the subdomain → /x
      if (pathname === "/admin" || pathname.startsWith("/admin/")) {
        const url = request.nextUrl.clone();
        url.pathname = pathname.replace(/^\/admin/, "") || "/";
        return NextResponse.redirect(url, 307);
      }
      // Serve the admin route tree at the subdomain root: /x → /admin/x
      const url = request.nextUrl.clone();
      url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // ── Main host: /admin* belongs on the subdomain ─────────────
  // On real domains (xshop.pk) /admin redirects to admin.xshop.pk.
  // On local dev (localhost / *.lvh.me / IPs) /admin is served directly —
  // subdomains aren't always resolvable in every local browser setup.
  if (!passThrough && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
    const hostOnly = hostname.toLowerCase();
    const isLocal = hostOnly === "localhost" || hostOnly.endsWith(".localhost") || hostOnly.endsWith(".lvh.me") || /^\d+\.\d+\.\d+\.\d+$/.test(hostOnly);
    if (isLocal) return NextResponse.next();
    const stripped = pathname.replace(/^\/admin/, "") || "/";
    return NextResponse.redirect(adminRedirectTarget(request, hostHeader, port ?? "", stripped), 307);
  }

  // ── Storefront: ensure guest cart/wishlist cookies exist ────
  const response = NextResponse.next();
  for (const name of [CART_COOKIE, WISHLIST_COOKIE]) {
    if (!request.cookies.get(name)?.value) {
      response.cookies.set(name, crypto.randomUUID(), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: ONE_YEAR,
      });
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
