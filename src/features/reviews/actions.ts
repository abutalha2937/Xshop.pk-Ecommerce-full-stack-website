"use server";

import { prisma } from "@/lib/db";
import { reviewSchema } from "@/lib/validation";
import { getCustomerSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export async function submitReviewAction(input: {
  productId: string;
  name: string;
  rating: number;
  title?: string;
  comment: string;
}) {
  if (!(await rateLimit("review", 5, 10 * 60_000))) {
    return { ok: false, error: "Too many attempts. Try again later." };
  }
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review" };

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } });
  if (!product) return { ok: false, error: "Product not found" };

  const customer = await getCustomerSession();
  await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      name: customer?.name ?? parsed.data.name,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      comment: parsed.data.comment,
      status: "pending",
    },
  });
  return { ok: true };
}
