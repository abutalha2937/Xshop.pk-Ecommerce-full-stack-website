"use server";

import { revalidatePath } from "next/cache";
import { RMA_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;

// Approve or reject a return request
export async function decideRmaAction(id: string, decision: "approved" | "rejected", notes?: string): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  const rma = await prisma.rmaRequest.findUnique({ where: { id } });
  if (!rma) return { ok: false, error: "RMA not found" };
  await prisma.rmaRequest.update({
    where: { id },
    data: { status: decision, adminNotes: notes ?? rma.adminNotes },
  });
  await logAdminAction(admin.id, `rma.${decision}`, "rmaRequest", id);
  revalidatePath("/admin/corporate");
  return ok;
}

// Customer shipped it back / item arrived
export async function markRmaReceivedAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  const rma = await prisma.rmaRequest.findUnique({ where: { id } });
  if (!rma) return { ok: false, error: "RMA not found" };
  await prisma.rmaRequest.update({ where: { id }, data: { status: "received", receivedAt: new Date() } });
  await logAdminAction(admin.id, "rma.received", "rmaRequest", id);
  revalidatePath("/admin/corporate");
  return ok;
}

// Inspect returned item — records condition; decides whether it can go back to stock
export async function inspectRmaAction(id: string, condition: string, restockQty: number): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  const rma = await prisma.rmaRequest.findUnique({ where: { id } });
  if (!rma) return { ok: false, error: "RMA not found" };
  if (!["good", "damaged", "defective"].includes(condition)) return { ok: false, error: "Invalid condition" };
  const qty = Math.max(0, Math.min(restockQty, rma.qty));

  await prisma.$transaction(async (tx) => {
    await tx.rmaRequest.update({
      where: { id },
      data: {
        status: qty > 0 ? "restocked" : "inspected",
        condition,
        restockQty: qty,
        inspectedAt: new Date(),
        restockedAt: qty > 0 ? new Date() : null,
      },
    });
    // Good-condition items go back to sellable stock when a product is linked
    if (qty > 0 && condition === "good" && rma.productId) {
      await tx.product.update({ where: { id: rma.productId }, data: { stock: { increment: qty } } });
      await tx.inventoryLog.create({
        data: { productId: rma.productId, change: qty, reason: `RMA ${rma.rmaNumber} restocked`, refType: "manual", refId: rma.id },
      });
    }
  });
  await logAdminAction(admin.id, "rma.inspect", "rmaRequest", id, { condition, restockQty: qty });
  revalidatePath("/admin/corporate");
  return ok;
}

// Link an issued refund to the RMA + close the loop
export async function resolveRmaAction(id: string, resolution: "refunded" | "exchanged" | "closed", refundId?: string): Promise<ActionResult> {
  const admin = await requireAdmin("corporate");
  const rma = await prisma.rmaRequest.findUnique({ where: { id } });
  if (!rma) return { ok: false, error: "RMA not found" };
  await prisma.rmaRequest.update({
    where: { id },
    data: { status: resolution, refundId: refundId ?? rma.refundId },
  });
  // If the order exists, mirror the resolution on it
  if (rma.orderId && resolution === "refunded") {
    await prisma.order.update({ where: { id: rma.orderId }, data: { status: "refunded" } }).catch(() => {});
  }
  await logAdminAction(admin.id, `rma.${resolution}`, "rmaRequest", id);
  revalidatePath("/admin/corporate");
  return ok;
}
