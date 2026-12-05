import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { CART_COOKIE, authCookieOptions } from "@/lib/auth";

// Abandoned-cart recovery link — /recover/<token>. Re-keys the visitor's cart
// cookie to the abandoned cart so their items reappear, then lands on /cart.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const cart = await prisma.cart.findUnique({ where: { recoveryToken: token }, include: { items: true } });
  if (!cart || cart.items.length === 0) {
    return NextResponse.redirect(new URL("/cart", _req.url));
  }
  const store = await cookies();
  store.set(CART_COOKIE, cart.sessionToken, authCookieOptions(60 * 60 * 24 * 365));
  if (cart.recoveryStatus === "link_created") {
    await prisma.cart.update({ where: { id: cart.id }, data: { recoveryStatus: "sent" } }).catch(() => {});
  }
  return NextResponse.redirect(new URL("/cart?recovered=1", _req.url));
}
