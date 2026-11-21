"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getOrCreateCart } from "@/lib/cart";
import { cartItemSchema } from "@/lib/validation";

export async function addToCartAction(productId: string, variantId?: string | null, qty = 1) {
  const parsed = cartItemSchema.safeParse({ productId, variantId: variantId ?? null, qty });
  if (!parsed.success) return { ok: false, error: "Invalid item" };

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "published") return { ok: false, error: "Product unavailable" };

  const variant = variantId
    ? await prisma.productVariant.findFirst({ where: { id: variantId, productId } })
    : null;
  if (variantId && !variant) return { ok: false, error: "Variant unavailable" };

  const available = variant ? variant.stock : product.stock;
  if (available <= 0) return { ok: false, error: "Out of stock" };

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findFirst({
    where: { cartId: cart.id, productId, variantId: variantId ?? null },
  });

  const newQty = (existing?.qty ?? 0) + parsed.data.qty;
  if (newQty > available) {
    return { ok: false, error: `Only ${available} in stock` };
  }

  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { qty: newQty } });
  } else {
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId, variantId: variantId ?? null, qty: parsed.data.qty },
    });
  }

  await refreshCartCache();
  return { ok: true };
}

export async function updateCartItemAction(itemId: string, qty: number) {
  if (!Number.isInteger(qty) || qty < 0 || qty > 99) return { ok: false };
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { product: true, variant: true } });
  if (!item) return { ok: false };
  if (qty === 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    const available = item.variant ? item.variant.stock : item.product.stock;
    await prisma.cartItem.update({
      where: { id: itemId },
      data: { qty: Math.min(qty, available) },
    });
  }
  await refreshCartCache();
  return { ok: true };
}

export async function removeCartItemAction(itemId: string) {
  await prisma.cartItem.deleteMany({ where: { id: itemId } });
  await refreshCartCache();
  return { ok: true };
}

async function refreshCartCache() {
  revalidatePath("/", "layout");
}
