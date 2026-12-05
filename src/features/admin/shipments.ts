"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";
import { SHIPMENT_STATUSES, type ShipmentStatus, COURIERS } from "@/lib/constants";

// ---------- Courier connection settings ----------

const COURIER_SETTING_KEYS = ["enabled", "api_key", "account_no", "origin", "webhook_secret", "service"];

export async function saveCourierSettingsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("shipments");
  try {
    const { setSetting, setSecretSetting } = await import("@/lib/settings");
    for (const courier of ["tcs", "leopards", "mnp", "trax", "postex"]) {
      for (const k of COURIER_SETTING_KEYS) {
        const field = `courier_${courier}_${k}`;
        const v = String(formData.get(field) ?? "").trim();
        if (k === "api_key" || k === "webhook_secret") {
          if (v !== "") await setSecretSetting(field, v); // blank keeps existing
        } else if (k === "enabled") {
          await setSetting(field, v === "on" ? "true" : "false");
        } else if (v !== "") {
          await setSetting(field, v);
        }
      }
    }
    await logAdminAction(admin.id, "courier.settings.save", "settings");
    revalidatePath("/admin/shipping");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Save failed" };
  }
}

export async function testCourierConnectionAction(courier: string): Promise<ActionResult> {
  await requireAdmin("shipments");
  const { getCourierAdapter } = await import("@/lib/couriers");
  const adapter = getCourierAdapter(courier);
  if (!adapter) return { ok: false, error: "Unknown courier" };
  return adapter.testConnection();
}

// Manual status refresh fallback — polls the courier API when configured,
// otherwise returns an honest not-configured error (webhooks remain primary).
export async function refreshShipmentStatusAction(shipmentId: string): Promise<ActionResult> {
  const admin = await requireAdmin("shipments");
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment?.trackingNumber) return { ok: false, error: "No tracking number" };
  const { getCourierAdapter } = await import("@/lib/couriers");
  const adapter = getCourierAdapter(shipment.courier);
  if (!adapter) return { ok: false, error: "Unknown courier" };
  const r = await adapter.pollStatus(shipment.trackingNumber);
  if (!r.ok) return { ok: false, error: r.error };
  if (r.status) {
    await prisma.shipment.update({ where: { id: shipmentId }, data: { status: r.status, lastSyncAt: new Date(), lastSyncStatus: `poll:${r.status}` } });
    await logAdminAction(admin.id, "shipment.refresh", "shipment", shipmentId, { status: r.status });
    revalidatePath("/admin/shipping");
  }
  return { ok: true };
}



type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;

// Map shipment status → order status so tracking stays in sync
const SHIPMENT_TO_ORDER: Partial<Record<ShipmentStatus, string>> = {
  pickup_scheduled: "ready_for_dispatch",
  in_transit: "shipped",
  out_for_delivery: "out_for_delivery",
  delivered: "delivered",
  failed: "failed_delivery",
  rto: "returned",
};

// Book a shipment for an order (manual booking record — courier API integrations
// can later push real consignment numbers into the same fields).
export async function createShipmentAction(orderId: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("shipments");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  const courier = String(formData.get("courier") ?? "");
  if (!COURIERS.includes(courier as (typeof COURIERS)[number])) return { ok: false, error: "Invalid courier" };

  const trackingNumber = String(formData.get("trackingNumber") ?? "") || null;
  await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.create({
      data: {
        orderId,
        courier,
        trackingNumber,
        codAmount: order.paymentMethod === "cod" ? (order.codAmount ?? order.total) : null,
      },
    });
    // Mirror courier + tracking onto the order for the storefront tracker
    await tx.order.update({
      where: { id: orderId },
      data: { courier, trackingNumber: trackingNumber ?? order.trackingNumber },
    });
    await tx.orderStatusHistory.create({
      data: { orderId, status: order.status, note: `Shipment booked via ${courier}${trackingNumber ? ` — ${trackingNumber}` : ""}` },
    });
    return shipment;
  });
  await logAdminAction(admin.id, "shipment.create", "order", orderId, { courier, trackingNumber });
  revalidatePath(`/admin/orders/${orderId}`);
  return ok;
}

export async function updateShipmentStatusAction(shipmentId: string, status: string, note?: string): Promise<ActionResult> {
  const admin = await requireAdmin("shipments");
  if (!SHIPMENT_STATUSES.includes(status as ShipmentStatus)) return { ok: false, error: "Invalid status" };
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, include: { order: true } });
  if (!shipment) return { ok: false, error: "Shipment not found" };

  await prisma.$transaction(async (tx) => {
    await tx.shipment.update({
      where: { id: shipmentId },
      data: {
        status,
        lastSyncAt: new Date(),
        lastSyncStatus: `manual:${status}`,
        pickupAt: status === "pickup_scheduled" ? new Date() : shipment.pickupAt,
        deliveredAt: status === "delivered" ? new Date() : shipment.deliveredAt,
      },
    });
    const orderStatus = SHIPMENT_TO_ORDER[status as ShipmentStatus];
    if (orderStatus && shipment.order.status !== orderStatus) {
      await tx.order.update({ where: { id: shipment.orderId }, data: { status: orderStatus } });
      await tx.orderStatusHistory.create({
        data: { orderId: shipment.orderId, status: orderStatus, note: note || `Courier update — ${status.replace(/_/g, " ")}` },
      });
      // Delivered COD → mark collected; RTO → restore stock happens via markRtoAction/manual
      if (status === "delivered" && shipment.order.paymentMethod === "cod") {
        await tx.order.update({ where: { id: shipment.orderId }, data: { codCollectedAt: new Date(), paymentStatus: "paid" } });
        await tx.payment.updateMany({ where: { orderId: shipment.orderId, method: "cod", status: "pending" }, data: { status: "paid", processedAt: new Date() } });
      }
    }
  });
  await logAdminAction(admin.id, "shipment.status", "shipment", shipmentId, { status });
  revalidatePath(`/admin/orders/${shipment.orderId}`);
  revalidatePath("/admin/orders");
  return ok;
}

export async function updateShipmentTrackingAction(shipmentId: string, trackingNumber: string): Promise<ActionResult> {
  const admin = await requireAdmin("shipments");
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment) return { ok: false, error: "Shipment not found" };
  await prisma.$transaction(async (tx) => {
    await tx.shipment.update({ where: { id: shipmentId }, data: { trackingNumber: trackingNumber || null } });
    await tx.order.update({ where: { id: shipment.orderId }, data: { trackingNumber: trackingNumber || null } });
  });
  await logAdminAction(admin.id, "shipment.tracking", "shipment", shipmentId);
  revalidatePath(`/admin/orders/${shipment.orderId}`);
  return ok;
}
