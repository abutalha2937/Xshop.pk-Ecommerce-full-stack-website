"use server";

import { prisma } from "@/lib/db";
import { ensureSessionToken, getCustomerSession } from "@/lib/auth";

export async function toggleWishlistAction(productId: string) {
  const token = await ensureSessionToken("wishlist");
  const customer = await getCustomerSession();

  const existing = await prisma.wishlistItem.findFirst({
    where: customer
      ? { customerId: customer.id, productId }
      : { sessionToken: token, productId },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return { ok: true, wishlisted: false };
  }
  await prisma.wishlistItem.create({
    data: {
      productId,
      customerId: customer?.id ?? null,
      sessionToken: customer ? null : token,
    },
  });
  return { ok: true, wishlisted: true };
}

export async function getWishlistIds(): Promise<string[]> {
  const token = await ensureSessionToken("wishlist");
  const customer = await getCustomerSession();
  const items = await prisma.wishlistItem.findMany({
    where: customer ? { customerId: customer.id } : { sessionToken: token },
    select: { productId: true },
  });
  return items.map((i) => i.productId);
}
