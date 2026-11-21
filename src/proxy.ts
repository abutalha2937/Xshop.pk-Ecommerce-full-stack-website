import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CART_COOKIE, WISHLIST_COOKIE } from "@/lib/auth";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Ensures guest cart/wishlist session cookies exist before any Server Component renders,
// so read-only cookie access during render always finds a token.
export function proxy(request: NextRequest) {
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
