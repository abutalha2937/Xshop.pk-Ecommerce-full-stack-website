import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CART_COOKIE, WISHLIST_COOKIE } from "@/lib/auth";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Admin panel is a normal route: <any-domain>/admin — no subdomain needed.
export function proxy(request: NextRequest) {
  // Ensure guest cart/wishlist cookies exist (skip static/api/upload paths).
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
