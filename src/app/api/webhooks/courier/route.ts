import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";
import crypto from "crypto";

// Generic courier webhook receiver. Couriers (TCS/Leopards/M&P/Trax/PostEx) push
// tracking events here; the payload is logged to WebhookLog and, when the courier
// config includes a secret, verified via X-Webhook-Secret header.
//
// Expected minimal payload: { "tracking": "CN123", "status": "in_transit" }
// Status values map onto shipment statuses; unknown values are stored but skipped.

const STATUS_MAP: Record<string, string> = {
  booked: "booked",
  pickup_scheduled: "pickup_scheduled",
  picked: "pickup_scheduled",
  dispatched: "in_transit",
  in_transit: "in_transit",
  transit: "in_transit",
  out_for_delivery: "out_for_delivery",
  ofd: "out_for_delivery",
  delivered: "delivered",
  failed: "failed",
  failed_delivery: "failed",
  undelivered: "failed",
  rto: "rto",
  return_to_origin: "rto",
  returned: "rto",
  cancelled: "cancelled",
};

export async function POST(req: NextRequest) {
  if (!(await rateLimit("courier-webhook", 120, 60_000))) {
    return NextResponse.json({ ok: false, error: "Rate limited" }, { status: 429 });
  }
  const source = req.nextUrl.searchParams.get("source") ?? "unknown";

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  // Shared secret is REQUIRED — without it anyone could forge delivery/RTO
  // status updates. Set courier_<source>_webhook_secret in settings.
  const expectedSecret = await getSetting(`courier_${source}_webhook_secret`, "");
  if (!expectedSecret) {
    await prisma.webhookLog.create({ data: { source, event: "auth_failed", payload: payload as object, error: "No webhook secret configured for this courier" } });
    return NextResponse.json({ ok: false, error: "Webhook not configured" }, { status: 401 });
  }
  const provided = req.headers.get("x-webhook-secret") ?? "";
  const valid =
    provided.length === expectedSecret.length &&
    crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expectedSecret));
  if (!valid) {
    await prisma.webhookLog.create({ data: { source, event: "auth_failed", payload: payload as object, error: "Invalid webhook secret" } });
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (payload ?? {}) as Record<string, unknown>;
  const tracking = String(body.tracking ?? body.trackingNumber ?? body.cn ?? "");
  const rawStatus = String(body.status ?? "").toLowerCase();
  const mapped = STATUS_MAP[rawStatus];

  const log = await prisma.webhookLog.create({
    data: { source, event: rawStatus || "unknown", payload: payload as object },
  });

  if (!tracking || !mapped) {
    await prisma.webhookLog.update({ where: { id: log.id }, data: { error: !tracking ? "No tracking number" : `Unmapped status "${rawStatus}"` } });
    return NextResponse.json({ ok: true, processed: false });
  }

  const shipment = await prisma.shipment.findFirst({ where: { trackingNumber: tracking } });
  if (!shipment) {
    await prisma.webhookLog.update({ where: { id: log.id }, data: { error: `No shipment for tracking ${tracking}` } });
    return NextResponse.json({ ok: true, processed: false });
  }

  const SHIPMENT_TO_ORDER: Record<string, string> = {
    pickup_scheduled: "ready_for_dispatch",
    in_transit: "shipped",
    out_for_delivery: "out_for_delivery",
    delivered: "delivered",
    failed: "failed_delivery",
    rto: "returned",
  };

  await prisma.$transaction(async (tx) => {
    await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: mapped,
        lastSyncAt: new Date(),
        lastSyncStatus: `webhook:${rawStatus}`,
        deliveredAt: mapped === "delivered" ? new Date() : undefined,
      },
    });
    const orderStatus = SHIPMENT_TO_ORDER[mapped];
    if (orderStatus) {
      await tx.order.update({ where: { id: shipment.orderId }, data: { status: orderStatus } });
      await tx.orderStatusHistory.create({
        data: { orderId: shipment.orderId, status: orderStatus, note: `Courier webhook — ${rawStatus.replace(/_/g, " ")}` },
      });
      if (mapped === "delivered") {
        const order = await tx.order.findUnique({ where: { id: shipment.orderId } });
        if (order?.paymentMethod === "cod") {
          await tx.order.update({ where: { id: shipment.orderId }, data: { codCollectedAt: new Date(), paymentStatus: "paid" } });
          await tx.payment.updateMany({ where: { orderId: shipment.orderId, method: "cod", status: "pending" }, data: { status: "paid", processedAt: new Date() } });
        }
      }
    }
  });
  await prisma.webhookLog.update({ where: { id: log.id }, data: { processed: true } });
  return NextResponse.json({ ok: true, processed: true });
}
