"use server";

import { prisma } from "@/lib/db";
import { reviewSchema } from "@/lib/validation";
import { getCustomerSession } from "@/lib/auth";

export async function submitReviewAction(input: {
  productId: string;
  name: string;
  rating: number;
  title?: string;
  comment: string;
}) {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review" };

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
