import { prisma } from "@/lib/db";

// Notification plumbing. Two sinks:
//  1. NotificationLog — outbound queue rows (whatsapp/sms/email) that a configured
//     provider (whatsappApiUrl / smsProviderUrl / smtpUrl settings) would deliver.
//  2. CustomerNotification — in-app center at /account/notifications.
// All callers treat these as fire-and-forget (.catch(() => {})).

export async function notifyCustomer(
  customerId: string | null | undefined,
  type: string,
  title: string,
  body?: string,
  link?: string,
) {
  if (!customerId) return;
  try {
    await prisma.customerNotification.create({
      data: { customerId, type, title, body: body ?? null, link: link ?? null },
    });
  } catch {
    // never break the caller
  }
}

export async function notifyOrderPlaced(
  order: { id: string; orderNumber: string; total: number; customerId?: string | null },
  name: string,
  phone: string,
  email?: string,
) {
  const body = `Hi ${name}, your order ${order.orderNumber} for PKR ${order.total.toLocaleString()} has been placed. We'll confirm it shortly.`;
  const tasks: Promise<unknown>[] = [
    prisma.notificationLog.create({
      data: {
        channel: "whatsapp", recipient: phone, template: "order.placed",
        subject: `Order ${order.orderNumber} placed`, body,
        refType: "order", refId: order.id, status: "queued",
      },
    }),
  ];
  if (email) {
    tasks.push(prisma.notificationLog.create({
      data: {
        channel: "email", recipient: email, template: "order.placed",
        subject: `Order ${order.orderNumber} confirmation`, body,
        refType: "order", refId: order.id, status: "queued",
      },
    }));
  }
  if (order.customerId) {
    tasks.push(notifyCustomer(order.customerId, "order", `Order ${order.orderNumber} placed`, `Total PKR ${order.total.toLocaleString()} — we'll confirm it shortly.`, `/account/orders`));
  }
  await Promise.allSettled(tasks);
}

export async function notifyOrderStatus(
  order: { id: string; orderNumber: string },
  status: string,
  meta: { name?: string; phone?: string | null; email?: string | null; tracking?: string; note?: string; customerId?: string | null },
) {
  const label = status.replace(/_/g, " ");
  const body = `Order ${order.orderNumber} is now ${label}${meta.tracking ? ` — tracking ${meta.tracking}` : ""}.`;
  const tasks: Promise<unknown>[] = [
    prisma.notificationLog.create({
      data: {
        channel: "whatsapp", recipient: meta.phone ?? null, template: `order.status.${status}`,
        subject: `Order ${order.orderNumber} update`, body,
        refType: "order", refId: order.id, status: "queued",
      },
    }),
  ];
  if (meta.email) {
    tasks.push(prisma.notificationLog.create({
      data: {
        channel: "email", recipient: meta.email, template: `order.status.${status}`,
        subject: `Order ${order.orderNumber} update`, body,
        refType: "order", refId: order.id, status: "queued",
      },
    }));
  }
  if (meta.customerId) {
    tasks.push(notifyCustomer(
      meta.customerId,
      ["shipped", "out_for_delivery", "delivered"].includes(status) ? "shipment" : "order",
      `Order ${order.orderNumber} — ${label}`,
      meta.tracking ? `Tracking: ${meta.tracking}` : meta.note,
      `/account/orders/${order.id}`,
    ));
  }
  await Promise.allSettled(tasks);
}
