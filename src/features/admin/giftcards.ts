"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string };
const ok: ActionResult = { ok: true };

function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `GC-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}-${s.slice(12)}`;
}

export async function createGiftCardAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  try {
    const value = Math.round(Number(formData.get("value")));
    if (!Number.isFinite(value) || value <= 0) return { ok: false, error: "Invalid value" };
    const customCode = String(formData.get("code") ?? "").trim().toUpperCase();
    const code = customCode || genCode();
    const customerId = String(formData.get("customerId") ?? "") || null;
    const expiresAt = String(formData.get("expiresAt") ?? "") || null;
    const note = String(formData.get("note") ?? "") || null;

    const card = await prisma.$transaction(async (tx) => {
      const c = await tx.giftCard.create({
        data: { code, initialValue: value, balance: value, customerId, note, expiresAt: expiresAt ? new Date(expiresAt) : null },
      });
      await tx.giftCardTransaction.create({ data: { cardId: c.id, amount: value, note: "Issued" } });
      return c;
    });
    await logAdminAction(admin.id, "giftcard.create", "giftcard", card.id, { code: card.code, value });
    revalidatePath("/admin/gift-cards");
    return ok;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed" };
  }
}

export async function adjustGiftCardAction(cardId: string, amount: number, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  const card = await prisma.giftCard.findUnique({ where: { id: cardId } });
  if (!card) return { ok: false, error: "Card not found" };
  const next = card.balance + amount;
  if (next < 0) return { ok: false, error: "Balance cannot go below zero" };
  await prisma.$transaction([
    prisma.giftCard.update({ where: { id: cardId }, data: { balance: next } }),
    prisma.giftCardTransaction.create({ data: { cardId, amount, note: note ?? "Manual adjustment" } }),
  ]);
  await logAdminAction(admin.id, "giftcard.adjust", "giftcard", cardId, { amount });
  revalidatePath("/admin/gift-cards");
  return ok;
}

export async function toggleGiftCardAction(cardId: string): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  const card = await prisma.giftCard.findUnique({ where: { id: cardId } });
  if (!card) return { ok: false, error: "Card not found" };
  await prisma.giftCard.update({ where: { id: cardId }, data: { disabledAt: card.disabledAt ? null : new Date() } });
  await logAdminAction(admin.id, card.disabledAt ? "giftcard.enable" : "giftcard.disable", "giftcard", cardId);
  revalidatePath("/admin/gift-cards");
  return ok;
}

// Refund-to-credit — issues a gift card for a refunded amount and links it to
// the order's customer. Used from the order/RMA refund flow.
export async function refundToCreditAction(orderId: string, amount: number): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Invalid amount" };

  const card = await prisma.$transaction(async (tx) => {
    const c = await tx.giftCard.create({
      data: { code: genCode(), initialValue: amount, balance: amount, customerId: order.customerId, note: `Refund credit — ${order.orderNumber}` },
    });
    await tx.giftCardTransaction.create({ data: { cardId: c.id, orderId, amount, note: `Refund-to-credit for ${order.orderNumber}` } });
    await tx.orderStatusHistory.create({ data: { orderId, status: order.status, note: `Refund credited to gift card ${c.code} (${amount} PKR)` } });
    return c;
  });
  await logAdminAction(admin.id, "giftcard.refund_credit", "order", orderId, { code: card.code, amount });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/gift-cards");
  return ok;
}
