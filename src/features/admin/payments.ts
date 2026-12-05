"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/constants";

type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;

// Record a manual payment against an order (bank transfer / mobile wallet proof,
// partial COD collection, gateway callback import, etc.)
export async function recordPaymentAction(orderId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  const method = String(formData.get("method") ?? "");
  if (!PAYMENT_METHODS.includes(method as (typeof PAYMENT_METHODS)[number])) return { ok: false, error: "Invalid method" };
  const amount = parseInt(String(formData.get("amount") ?? ""), 10);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Invalid amount" };
  const status = String(formData.get("status") ?? "paid");
  if (!PAYMENT_STATUSES.includes(status as (typeof PAYMENT_STATUSES)[number])) return { ok: false, error: "Invalid status" };

  await prisma.payment.create({
    data: {
      orderId,
      method,
      amount,
      status,
      gateway: String(formData.get("gateway") ?? "") || null,
      reference: String(formData.get("reference") ?? "") || null,
      senderInfo: String(formData.get("senderInfo") ?? "") || null,
      fee: parseInt(String(formData.get("fee") ?? ""), 10) || null,
      note: String(formData.get("note") ?? "") || null,
      processedAt: status === "paid" ? new Date() : null,
    },
  });
  await syncOrderPaymentStatus(orderId);
  await logAdminAction(admin.id, "payment.record", "order", orderId, { method, amount, status });
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

export async function updatePaymentAction(paymentId: string, status: string, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  if (!PAYMENT_STATUSES.includes(status as (typeof PAYMENT_STATUSES)[number])) return { ok: false, error: "Invalid status" };
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return { ok: false, error: "Payment not found" };
  await prisma.payment.update({
    where: { id: paymentId },
    data: { status, note: note ?? payment.note, processedAt: status === "paid" ? new Date() : payment.processedAt },
  });
  await syncOrderPaymentStatus(payment.orderId);
  await logAdminAction(admin.id, "payment.update", "payment", paymentId, { status });
  revalidatePath(`/admin/orders/${payment.orderId}`);
  return ok;
}

export async function recordRefundAction(orderId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { refunds: true } });
  if (!order) return { ok: false, error: "Order not found" };
  const amount = parseInt(String(formData.get("amount") ?? ""), 10);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Invalid amount" };
  const alreadyRefunded = order.refunds.filter((r) => r.status === "processed").reduce((s, r) => s + r.amount, 0);
  if (alreadyRefunded + amount > order.total) return { ok: false, error: "Refund exceeds order total" };

  await prisma.refund.create({
    data: {
      orderId,
      amount,
      reason: String(formData.get("reason") ?? "") || null,
      method: String(formData.get("method") ?? "") || null,
    },
  });
  await logAdminAction(admin.id, "refund.create", "order", orderId, { amount });
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

export async function processRefundAction(refundId: string, action: "processed" | "rejected"): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  const refund = await prisma.refund.findUnique({ where: { id: refundId } });
  if (!refund) return { ok: false, error: "Refund not found" };
  await prisma.$transaction(async (tx) => {
    await tx.refund.update({ where: { id: refundId }, data: { status: action, processedAt: new Date() } });
    await tx.orderStatusHistory.create({
      data: { orderId: refund.orderId, status: "refunded", note: `Refund ${action} — ${refund.amount} PKR` },
    });
  });
  await syncOrderPaymentStatus(refund.orderId);
  await logAdminAction(admin.id, `refund.${action}`, "refund", refundId);
  revalidatePath(`/admin/orders/${refund.orderId}`);
  return ok;
}

// Keeps order.paymentStatus consistent with recorded payments + refunds.
async function syncOrderPaymentStatus(orderId: string) {
  const [payments, refunds, order] = await Promise.all([
    prisma.payment.findMany({ where: { orderId } }),
    prisma.refund.findMany({ where: { orderId, status: "processed" } }),
    prisma.order.findUnique({ where: { id: orderId } }),
  ]);
  if (!order) return;
  const paid = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const refunded = refunds.reduce((s, r) => s + r.amount, 0);

  let status: string;
  if (refunded >= paid && refunded > 0) status = "refunded";
  else if (refunded > 0) status = "partially_refunded";
  else if (paid >= order.total && order.total > 0) status = "paid";
  else if (paid > 0) status = "awaiting_verification";
  else status = order.paymentMethod === "cod" ? "pending" : "awaiting_verification";

  if (status !== order.paymentStatus) {
    await prisma.order.update({ where: { id: orderId }, data: { paymentStatus: status } });
  }
}
