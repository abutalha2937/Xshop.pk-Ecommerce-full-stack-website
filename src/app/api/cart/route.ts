import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCartWithProducts } from "@/lib/cart";
import { ensureSessionToken } from "@/lib/auth";

export async function GET() {
  const { items } = await getCartWithProducts();
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * (i.variant?.price ?? i.product.price), 0);
  return NextResponse.json({
    count,
    total,
    items: items.map((i) => ({
      id: i.id,
      productId: i.productId,
      variantId: i.variantId,
      qty: i.qty,
      title: i.product.title,
      slug: i.product.slug,
      variantName: i.variant?.name ?? null,
      price: i.variant?.price ?? i.product.price,
      compareAtPrice: i.product.compareAtPrice,
      image: i.product.images[0]?.url ?? null,
    })),
  });
}

export async function DELETE() {
  const token = await ensureSessionToken("cart");
  await prisma.cartItem.deleteMany({ where: { cart: { sessionToken: token } } });
  return NextResponse.json({ ok: true });
}
