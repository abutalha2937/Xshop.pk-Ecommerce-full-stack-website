"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";
import { notifyCustomer } from "@/lib/notify";

type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;

// ── Wallet ────────────────────────────────────────────────────

export async function issueStoreCreditAction(customerId: string, amount: number, reason: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 1_000_000) {
    return { ok: false, error: "Enter a valid amount (PKR, non-zero)" };
  }
  if (!reason.trim()) return { ok: false, error: "Reason is required for credit adjustments" };

  const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { storeCredit: true } });
  if (!customer) return { ok: false, error: "Customer not found" };
  if (customer.storeCredit + amount < 0) return { ok: false, error: "Balance cannot go negative" };

  // Idempotency: identical admin+amount+reason within 60s = likely double-click
  const dup = await prisma.walletTransaction.findFirst({
    where: { customerId, amount, reason: reason.trim(), adminId: admin.id, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (dup) return { ok: false, error: "Duplicate — this adjustment was already recorded" };

  await prisma.$transaction(async (tx) => {
    const c = await tx.customer.update({ where: { id: customerId }, data: { storeCredit: { increment: amount } } });
    await tx.walletTransaction.create({
      data: { customerId, amount, type: amount > 0 ? "issued" : "adjust", reason: reason.trim(), refType: "admin", adminId: admin.id, balanceAfter: c.storeCredit },
    });
  });
  await logAdminAction(admin.id, "customer.credit", "customer", customerId, { amount, reason });
  notifyCustomer(customerId, "account", amount > 0 ? `Store credit added — Rs ${amount.toLocaleString()}` : `Store credit adjusted — Rs ${Math.abs(amount).toLocaleString()}`, reason, "/account/wallet").catch(() => {});
  revalidatePath(`/admin/customers/${customerId}`);
  return ok;
}

export async function adjustLoyaltyPointsAction(customerId: string, points: number, reason: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  if (!Number.isInteger(points) || points === 0) return { ok: false, error: "Enter a valid points amount" };
  if (!reason.trim()) return { ok: false, error: "Reason is required" };

  const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { loyaltyPoints: true } });
  if (!customer) return { ok: false, error: "Customer not found" };
  if (customer.loyaltyPoints + points < 0) return { ok: false, error: "Points cannot go negative" };

  await prisma.$transaction(async (tx) => {
    const c = await tx.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { increment: points } } });
    await tx.loyaltyTransaction.create({
      data: { customerId, points, type: "adjust", reason: reason.trim(), refType: "admin", adminId: admin.id, balanceAfter: c.loyaltyPoints },
    });
  });
  await logAdminAction(admin.id, "customer.points", "customer", customerId, { points, reason });
  revalidatePath(`/admin/customers/${customerId}`);
  return ok;
}

// ── Support tickets (admin side) ──────────────────────────────

export async function adminReplyTicketAction(ticketId: string, body: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  if (body.trim().length < 2) return { ok: false, error: "Message is too short" };
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { ok: false, error: "Ticket not found" };
  await prisma.supportMessage.create({ data: { ticketId, authorType: "admin", body: body.slice(0, 3000) } });
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status: "waiting_customer" } });
  await logAdminAction(admin.id, "ticket.reply", "supportTicket", ticketId);
  notifyCustomer(ticket.customerId, "account", `Support replied — ${ticket.ticketNumber}`, ticket.subject, `/account/support/${ticketId}`).catch(() => {});
  revalidatePath(`/admin/support/${ticketId}`);
  return ok;
}

export async function adminSetTicketStatusAction(ticketId: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  if (!["open", "in_progress", "waiting_customer", "resolved", "closed"].includes(status)) return { ok: false, error: "Invalid status" };
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { ok: false, error: "Ticket not found" };
  await prisma.supportTicket.update({ where: { id: ticketId }, data: { status } });
  await logAdminAction(admin.id, "ticket.status", "supportTicket", ticketId, { status });
  if (status === "resolved" || status === "closed") {
    notifyCustomer(ticket.customerId, "account", `Ticket ${ticket.ticketNumber} ${status}`, ticket.subject, `/account/support/${ticketId}`).catch(() => {});
  }
  revalidatePath(`/admin/support/${ticketId}`);
  revalidatePath("/admin/support");
  return ok;
}

// ── Deletion requests ─────────────────────────────────────────

export async function processDeletionAction(customerId: string, decision: "approve" | "reject"): Promise<ActionResult> {
  const admin = await requireAdmin("customers");
  const req = await prisma.accountDeletionRequest.findUnique({ where: { customerId } });
  if (!req || req.status !== "pending") return { ok: false, error: "No pending request" };

  if (decision === "reject") {
    await prisma.accountDeletionRequest.update({ where: { customerId }, data: { status: "rejected", processedAt: new Date(), adminId: admin.id } });
    notifyCustomer(customerId, "account", "Your deletion request was reviewed", "It was declined — contact support if you have questions.", "/account/security").catch(() => {});
  } else {
    // Anonymize PII; order + financial records are preserved for legal retention.
    await prisma.$transaction(async (tx) => {
      await tx.address.deleteMany({ where: { customerId } });
      await tx.wishlistItem.deleteMany({ where: { customerId } });
      await tx.recentlyViewed.deleteMany({ where: { customerId } });
      await tx.customerNotification.deleteMany({ where: { customerId } });
      await tx.customer.update({
        where: { id: customerId },
        data: {
          name: "Deleted User",
          email: null,
          phone: `deleted-${customerId}`,
          passwordHash: null,
          isActive: false,
          sessionVersion: { increment: 1 },
          dob: null,
          emailVerifiedAt: null,
          phoneVerifiedAt: null,
          marketingEmail: false,
          marketingSms: false,
          marketingWhatsapp: false,
        },
      });
      await tx.accountDeletionRequest.update({ where: { customerId }, data: { status: "completed", processedAt: new Date(), adminId: admin.id } });
    });
  }
  await logAdminAction(admin.id, `customer.delete.${decision}`, "customer", customerId);
  revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin/customers");
  return ok;
}
