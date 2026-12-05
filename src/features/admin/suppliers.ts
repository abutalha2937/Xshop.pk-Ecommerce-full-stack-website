"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "@/features/admin/auth";
import { fireTrigger } from "@/lib/automation";

type ActionResult = { ok: boolean; error?: string };

async function nextPoNumber(): Promise<string> {
  const count = await prisma.purchaseOrder.count();
  return `PO-${String(count + 1).padStart(4, "0")}`;
}

export async function saveSupplierAction(data: {
  id?: string;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive: boolean;
}): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  if (!data.name.trim()) return { ok: false, error: "Supplier name is required" };
  try {
    const fields = {
      name: data.name.trim(),
      contact: data.contact?.trim() || null,
      phone: data.phone?.trim() || null,
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      notes: data.notes?.trim() || null,
      isActive: data.isActive,
    };
    const supplier = data.id
      ? await prisma.supplier.update({ where: { id: data.id }, data: fields })
      : await prisma.supplier.create({ data: fields });
    await logAdminAction(admin.id, "supplier.save", "supplier", supplier.id);
    revalidatePath("/admin/suppliers");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to save supplier" };
  }
}

export async function deleteSupplierAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  try {
    const poCount = await prisma.purchaseOrder.count({ where: { supplierId: id } });
    if (poCount > 0) return { ok: false, error: "Supplier has purchase orders — deactivate instead" };
    await prisma.supplier.delete({ where: { id } });
    await logAdminAction(admin.id, "supplier.delete", "supplier", id);
    revalidatePath("/admin/suppliers");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to delete supplier" };
  }
}

export async function createPurchaseOrderAction(data: {
  supplierId: string;
  notes?: string;
  expectedAt?: string;
  items: { productId: string; qty: number; unitCost: number }[];
}): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  if (!data.items.length) return { ok: false, error: "Add at least one item" };
  if (data.items.some((i) => i.qty <= 0 || i.unitCost < 0)) return { ok: false, error: "Invalid item quantities or cost" };
  try {
    const po = await prisma.purchaseOrder.create({
      data: {
        poNumber: await nextPoNumber(),
        supplierId: data.supplierId,
        notes: data.notes?.trim() || null,
        expectedAt: data.expectedAt ? new Date(data.expectedAt) : null,
        status: "draft",
        items: { create: data.items.map((i) => ({ productId: i.productId, qty: i.qty, unitCost: Math.round(i.unitCost) })) },
      },
    });
    await logAdminAction(admin.id, "po.create", "purchase_order", po.id, { poNumber: po.poNumber });
    revalidatePath("/admin/suppliers");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create PO" };
  }
}

export async function updatePoStatusAction(id: string, status: "ordered" | "cancelled"): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  try {
    const po = await prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) return { ok: false, error: "PO not found" };
    if (po.status === "received" || po.status === "cancelled") return { ok: false, error: "PO is closed" };
    await prisma.purchaseOrder.update({ where: { id }, data: { status } });
    await logAdminAction(admin.id, "po.status", "purchase_order", id, { status });
    revalidatePath("/admin/suppliers");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update PO" };
  }
}

export async function receivePoItemAction(itemId: string, qty: number): Promise<ActionResult> {
  const admin = await requireAdmin("inventory");
  if (qty <= 0) return { ok: false, error: "Quantity must be positive" };
  try {
    const item = await prisma.purchaseOrderItem.findUnique({ where: { id: itemId }, include: { po: true } });
    if (!item) return { ok: false, error: "Item not found" };
    if (item.po.status === "cancelled" || item.po.status === "received") return { ok: false, error: "PO is closed" };
    const remaining = item.qty - item.receivedQty;
    const receive = Math.min(qty, remaining);
    if (receive <= 0) return { ok: false, error: "Nothing left to receive on this item" };

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrderItem.update({ where: { id: itemId }, data: { receivedQty: { increment: receive } } });
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: receive } } });
      await tx.inventoryLog.create({ data: { productId: item.productId, change: receive, reason: `PO ${item.po.poNumber} received`, refType: "po", refId: item.poId } });
      const all = await tx.purchaseOrderItem.findMany({ where: { poId: item.poId } });
      const fullyReceived = all.every((i) => i.receivedQty >= i.qty);
      const anyReceived = all.some((i) => i.receivedQty > 0);
      await tx.purchaseOrder.update({
        where: { id: item.poId },
        data: { status: fullyReceived ? "received" : anyReceived ? "partially_received" : item.po.status },
      });
    });
    await logAdminAction(admin.id, "po.receive", "purchase_order", item.poId, { itemId, qty: receive });
    fireTrigger("stock_received", "po", item.poId, `stock_received:${itemId}:${receive}`, `PO ${item.po.poNumber} received +${receive} units`).catch(() => {});
    revalidatePath("/admin/suppliers");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to receive item" };
  }
}
