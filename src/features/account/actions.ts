"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getCustomerSession, createSessionToken, CUSTOMER_COOKIE, authCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { formatPkPhone, isValidPkPhone, PK_PROVINCES } from "@/lib/utils";
import { addToCartAction } from "@/features/cart/actions";
import { notifyCustomer } from "@/lib/notify";

type ActionResult = { ok: boolean; error?: string; data?: unknown };
const ok = { ok: true } as const;

async function requireCustomer() {
  const c = await getCustomerSession();
  if (!c) redirect("/login");
  return c;
}

// ─── Addresses ────────────────────────────────────────────────

export async function saveAddressAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  const id = String(formData.get("id") ?? "");
  const label = String(formData.get("label") ?? "Home").trim() || "Home";
  const name = String(formData.get("name") ?? "").trim();
  const phone = formatPkPhone(String(formData.get("phone") ?? ""));
  const province = String(formData.get("province") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const area = String(formData.get("area") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim();
  const landmark = String(formData.get("landmark") ?? "").trim() || null;
  const isDefault = formData.get("isDefault") === "on" || formData.get("isDefault") === "true";

  if (name.length < 2) return { ok: false, error: "Recipient name is required" };
  if (!isValidPkPhone(phone)) return { ok: false, error: "Enter a valid mobile number (03XX-XXXXXXX)" };
  if (province && !PK_PROVINCES.includes(province)) return { ok: false, error: "Select a valid province" };
  if (!city || !address) return { ok: false, error: "City and street address are required" };
  if (address.length < 8) return { ok: false, error: "Enter a complete street address" };

  const data = { label, name, phone, province: province || null, city, area, address, landmark, isDefault };

  if (id) {
    const existing = await prisma.address.findFirst({ where: { id, customerId: customer.id } });
    if (!existing) return { ok: false, error: "Address not found" };
    if (isDefault) await prisma.address.updateMany({ where: { customerId: customer.id }, data: { isDefault: false } });
    await prisma.address.update({ where: { id }, data });
  } else {
    const count = await prisma.address.count({ where: { customerId: customer.id } });
    if (count >= 10) return { ok: false, error: "Maximum 10 saved addresses" };
    if (isDefault || count === 0) await prisma.address.updateMany({ where: { customerId: customer.id }, data: { isDefault: false } });
    await prisma.address.create({ data: { ...data, customerId: customer.id, isDefault: isDefault || count === 0 } });
  }
  revalidatePath("/account/addresses");
  return ok;
}

export async function deleteAddressAction(id: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  const a = await prisma.address.findFirst({ where: { id, customerId: customer.id } });
  if (!a) return { ok: false, error: "Address not found" };
  await prisma.address.delete({ where: { id } });
  // If it was default, promote the most recent remaining address
  if (a.isDefault) {
    const next = await prisma.address.findFirst({ where: { customerId: customer.id }, orderBy: { id: "desc" } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  revalidatePath("/account/addresses");
  return ok;
}

export async function setDefaultAddressAction(id: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  const a = await prisma.address.findFirst({ where: { id, customerId: customer.id } });
  if (!a) return { ok: false, error: "Address not found" };
  await prisma.$transaction([
    prisma.address.updateMany({ where: { customerId: customer.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
  return ok;
}

// ─── Orders ───────────────────────────────────────────────────

export async function buyAgainAction(orderId: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: customer.id },
    include: { items: { include: { product: true } } },
  });
  if (!order) return { ok: false, error: "Order not found" };

  let added = 0, skipped: string[] = [];
  for (const item of order.items) {
    if (item.product.status !== "published" || item.product.stock < item.qty) {
      skipped.push(item.title);
      continue;
    }
    await addToCartAction(item.productId, item.variantId, item.qty);
    added++;
  }
  revalidatePath("/cart");
  if (added === 0) return { ok: false, error: "None of the items are currently available" };
  return { ok: true, data: { added, skipped } };
}

const CANCELLABLE = ["pending", "confirmed"];

export async function requestCancelAction(orderId: string, reason: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  const order = await prisma.order.findFirst({ where: { id: orderId, customerId: customer.id } });
  if (!order) return { ok: false, error: "Order not found" };

  if (CANCELLABLE.includes(order.status)) {
    // Not yet dispatched — cancel immediately, restore stock
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: orderId }, data: { status: "cancelled" } });
      await tx.orderStatusHistory.create({ data: { orderId, status: "cancelled", note: `Cancelled by customer${reason ? `: ${reason.slice(0, 200)}` : ""}` } });
      for (const item of await tx.orderItem.findMany({ where: { orderId } })) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
        await tx.inventoryLog.create({ data: { productId: item.productId, variantId: item.variantId, change: item.qty, reason: `Order ${order.orderNumber} cancelled by customer`, refType: "order", refId: orderId } });
      }
      if (order.creditUsed > 0) {
        const c = await tx.customer.update({ where: { id: customer.id }, data: { storeCredit: { increment: order.creditUsed } } });
        await tx.walletTransaction.create({ data: { customerId: customer.id, amount: order.creditUsed, type: "reversed", reason: `Refund of credit used on cancelled order ${order.orderNumber}`, refType: "order", refId: orderId, balanceAfter: c.storeCredit } });
      }
    });
    await notifyCustomer(customer.id, "order", `Order ${order.orderNumber} cancelled`, "Your cancellation was processed. Stock and any credits have been restored.", `/account/orders/${orderId}`);
    revalidatePath("/account/orders");
    return ok;
  }

  if (["processing", "on_hold", "packed", "ready_for_dispatch"].includes(order.status)) {
    // Too late to auto-cancel — open a support ticket for staff review
    await prisma.supportTicket.create({
      data: {
        ticketNumber: "TKT-" + Math.floor(10000 + Math.random() * 90000),
        customerId: customer.id,
        subject: `Cancellation request — ${order.orderNumber}`,
        category: "order",
        orderId,
        messages: { create: { authorType: "customer", body: `Please cancel my order ${order.orderNumber}.${reason ? ` Reason: ${reason.slice(0, 500)}` : ""}` } },
      },
    });
    await notifyCustomer(customer.id, "order", `Cancellation requested — ${order.orderNumber}`, "Your order is already being prepared. Our team will review your request.", `/account/orders/${orderId}`);
    return { ok: true, data: { requested: true } };
  }

  return { ok: false, error: "This order can no longer be cancelled — it's already with the courier." };
}

// ─── Returns ──────────────────────────────────────────────────

const RETURN_WINDOW_DAYS = 14;

export async function submitReturnAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  if (!(await rateLimit("rma-customer", 5, 10 * 60_000))) return { ok: false, error: "Too many requests. Try later." };

  const orderId = String(formData.get("orderId") ?? "");
  const itemTitle = String(formData.get("itemTitle") ?? "");
  const qty = Math.max(1, Number(formData.get("qty") ?? 1) || 1);
  const reason = String(formData.get("reason") ?? "").trim();
  const resolution = String(formData.get("resolution") ?? "refund");
  const detail = String(formData.get("detail") ?? "").trim();

  const order = await prisma.order.findFirst({ where: { id: orderId, customerId: customer.id }, include: { items: true } });
  if (!order) return { ok: false, error: "Order not found" };
  if (order.status !== "delivered") return { ok: false, error: "Only delivered orders can be returned" };

  const deliveredAt = (await prisma.orderStatusHistory.findFirst({ where: { orderId, status: "delivered" }, orderBy: { createdAt: "desc" } }))?.createdAt ?? order.updatedAt;
  if (Date.now() - deliveredAt.getTime() > RETURN_WINDOW_DAYS * 86400000) {
    return { ok: false, error: `The ${RETURN_WINDOW_DAYS}-day return window has expired for this order` };
  }

  const item = order.items.find((i) => i.title === itemTitle);
  if (!item) return { ok: false, error: "Select a product from this order" };
  if (qty > item.qty) return { ok: false, error: `Only ${item.qty} unit(s) were ordered` };
  if (!reason) return { ok: false, error: "Select a reason" };
  if (!["refund", "exchange", "replacement"].includes(resolution)) return { ok: false, error: "Invalid resolution" };

  const existing = await prisma.rmaRequest.findFirst({ where: { orderId, productId: item.productId, status: { notIn: ["rejected", "closed"] } } });
  if (existing) return { ok: false, error: `A return for this item is already in progress (${existing.rmaNumber})` };

  const rma = await prisma.rmaRequest.create({
    data: {
      rmaNumber: "RMA-" + Math.floor(1000 + Math.random() * 9000),
      customerId: customer.id,
      orderId,
      orderNumber: order.orderNumber,
      name: customer.name,
      phone: customer.phone,
      product: item.title,
      productId: item.productId,
      qty,
      reason: detail ? `${reason} — ${detail.slice(0, 300)}` : reason,
      resolution,
      status: "new",
    },
  });
  if (order.status === "delivered") {
    await prisma.order.update({ where: { id: orderId }, data: { status: "return_requested" } });
    await prisma.orderStatusHistory.create({ data: { orderId, status: "return_requested", note: `Return requested: ${item.title} (${rma.rmaNumber})` } });
  }
  await notifyCustomer(customer.id, "return", `Return request ${rma.rmaNumber} submitted`, `${item.title} — we'll review it shortly.`, `/account/returns`);
  revalidatePath("/account/returns");
  return { ok: true, data: { rmaNumber: rma.rmaNumber } };
}

// ─── Wallet (read side lives on the page; adjustments are admin-side) ──

// ─── Notifications ────────────────────────────────────────────

export async function markNotificationReadAction(id: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  await prisma.customerNotification.updateMany({ where: { id, customerId: customer.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/account/notifications");
  return ok;
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const customer = await requireCustomer();
  await prisma.customerNotification.updateMany({ where: { customerId: customer.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/account/notifications");
  return ok;
}

// ─── Support tickets ──────────────────────────────────────────

export async function createTicketAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  if (!(await rateLimit("ticket", 5, 10 * 60_000))) return { ok: false, error: "Too many requests. Try later." };

  const subject = String(formData.get("subject") ?? "").trim();
  const category = String(formData.get("category") ?? "general");
  const orderId = String(formData.get("orderId") ?? "") || null;
  const body = String(formData.get("body") ?? "").trim();

  if (subject.length < 5) return { ok: false, error: "Enter a subject (min 5 characters)" };
  if (body.length < 10) return { ok: false, error: "Describe your issue (min 10 characters)" };
  if (!["order", "payment", "product", "delivery", "return", "general"].includes(category)) return { ok: false, error: "Invalid category" };

  if (orderId) {
    const owns = await prisma.order.findFirst({ where: { id: orderId, customerId: customer.id }, select: { id: true } });
    if (!owns) return { ok: false, error: "Order not found on your account" };
  }

  const t = await prisma.supportTicket.create({
    data: {
      ticketNumber: "TKT-" + Math.floor(10000 + Math.random() * 90000),
      customerId: customer.id, subject, category, orderId,
      messages: { create: { authorType: "customer", body: body.slice(0, 3000) } },
    },
  });
  revalidatePath("/account/support");
  return { ok: true, data: { ticketId: t.id, ticketNumber: t.ticketNumber } };
}

export async function replyTicketAction(ticketId: string, body: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  if (body.trim().length < 2) return { ok: false, error: "Message is too short" };
  const ticket = await prisma.supportTicket.findFirst({ where: { id: ticketId, customerId: customer.id } });
  if (!ticket) return { ok: false, error: "Ticket not found" };
  if (ticket.status === "closed") return { ok: false, error: "This ticket is closed" };
  await prisma.supportMessage.create({ data: { ticketId, authorType: "customer", body: body.slice(0, 3000) } });
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: "open" } });
  revalidatePath(`/account/support/${ticketId}`);
  return ok;
}

// ─── Security / profile ───────────────────────────────────────

export async function changePasswordAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  if (!(await rateLimit("change-pw", 5, 10 * 60_000))) return { ok: false, error: "Too many attempts. Try later." };

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!customer.passwordHash) return { ok: false, error: "This account has no password set" };
  if (!(await bcrypt.compare(current, customer.passwordHash))) return { ok: false, error: "Current password is incorrect" };
  if (next.length < 8) return { ok: false, error: "New password must be 8+ characters" };
  if (next !== confirm) return { ok: false, error: "Passwords don't match" };

  // Rotate session version — kills every other session, then re-issue this one
  const updated = await prisma.customer.update({
    where: { id: customer.id },
    data: { passwordHash: await bcrypt.hash(next, 10), sessionVersion: { increment: 1 } },
  });
  const token = await createSessionToken({ sub: customer.id, ver: updated.sessionVersion }, "30d");
  (await cookies()).set(CUSTOMER_COOKIE, token, authCookieOptions(60 * 60 * 24 * 30));
  return { ok: true };
}

export async function updateAccountDetailsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const dob = String(formData.get("dob") ?? "").trim();

  if (name.length < 2) return { ok: false, error: "Enter your full name" };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email" };

  if (email && email !== customer.email) {
    const dupe = await prisma.customer.findUnique({ where: { email } });
    if (dupe) return { ok: false, error: "That email is used by another account" };
  }

  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name,
      email: email || null,
      emailVerifiedAt: email && email !== customer.email ? null : customer.emailVerifiedAt,
      dob: dob ? new Date(dob) : null,
    },
  });
  revalidatePath("/account/security");
  revalidatePath("/account");
  return ok;
}

export async function updatePreferencesAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      marketingEmail: formData.get("marketingEmail") === "on",
      marketingSms: formData.get("marketingSms") === "on",
      marketingWhatsapp: formData.get("marketingWhatsapp") === "on",
    },
  });
  revalidatePath("/account/security");
  return ok;
}

export async function signOutAllDevicesAction(): Promise<never> {
  const customer = await requireCustomer();
  await prisma.customer.update({ where: { id: customer.id }, data: { sessionVersion: { increment: 1 } } });
  (await cookies()).delete(CUSTOMER_COOKIE);
  redirect("/login");
}

// ─── Claim guest order / deletion ─────────────────────────────

export async function claimOrderAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  if (!(await rateLimit("claim-order", 8, 10 * 60_000))) return { ok: false, error: "Too many attempts" };
  const orderNumber = String(formData.get("orderNumber") ?? "").trim().toUpperCase();

  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) return { ok: false, error: "Order not found — check the order number" };
  if (order.customerId === customer.id) return { ok: false, error: "This order is already on your account" };
  if (order.customerId) return { ok: false, error: "This order belongs to another account" };
  // Ownership proof: stored guest phone must match the account's verified phone
  const orderPhone = (order.guestPhone ?? "").replace(/\D/g, "");
  const myPhone = customer.phone.replace(/\D/g, "");
  if (!orderPhone || !myPhone || !(orderPhone.endsWith(myPhone.slice(-10)) || myPhone.endsWith(orderPhone.slice(-10)))) {
    return { ok: false, error: "The phone number on that order doesn't match your account" };
  }
  await prisma.order.update({ where: { id: order.id }, data: { customerId: customer.id } });
  revalidatePath("/account/orders");
  return { ok: true };
}

export async function requestDeletionAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const customer = await requireCustomer();
  const reason = String(formData.get("reason") ?? "").trim() || null;
  const existing = await prisma.accountDeletionRequest.findUnique({ where: { customerId: customer.id } });
  if (existing && existing.status === "pending") return { ok: false, error: "A deletion request is already pending review" };
  await prisma.accountDeletionRequest.upsert({
    where: { customerId: customer.id },
    update: { reason, status: "pending", requestedAt: new Date(), processedAt: null, adminId: null },
    create: { customerId: customer.id, reason },
  });
  revalidatePath("/account/security");
  return ok;
}

export async function cancelDeletionAction(): Promise<ActionResult> {
  const customer = await requireCustomer();
  await prisma.accountDeletionRequest.deleteMany({ where: { customerId: customer.id, status: "pending" } });
  revalidatePath("/account/security");
  return ok;
}

// ─── Recently viewed ──────────────────────────────────────────

export async function trackRecentlyViewedAction(productId: string) {
  const customer = await getCustomerSession();
  if (!customer) return;
  await prisma.recentlyViewed.upsert({
    where: { customerId_productId: { customerId: customer.id, productId } },
    update: { viewedAt: new Date() },
    create: { customerId: customer.id, productId },
  });
  // Keep the 20 most recent
  const ids = await prisma.recentlyViewed.findMany({ where: { customerId: customer.id }, orderBy: { viewedAt: "desc" }, skip: 20, select: { id: true } });
  if (ids.length) await prisma.recentlyViewed.deleteMany({ where: { id: { in: ids.map((i) => i.id) } } });
}

export async function removeRecentlyViewedAction(id: string): Promise<ActionResult> {
  const customer = await requireCustomer();
  await prisma.recentlyViewed.deleteMany({ where: { id, customerId: customer.id } });
  revalidatePath("/account/history");
  return ok;
}
