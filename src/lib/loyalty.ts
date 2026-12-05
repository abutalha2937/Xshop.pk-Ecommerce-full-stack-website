import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { notifyCustomer } from "@/lib/notify";

// Loyalty points — optional module, gated by the `loyaltyEnabled` setting.
// Earn rate: `loyaltyPointsPerRs` points per 1 PKR (default 0.01 = 1pt / Rs 100).
// Points are separate from wallet store credit, never negative.

async function loyaltyCfg() {
  const s = await getSettings();
  return {
    enabled: String(s.loyaltyEnabled ?? "false") === "true",
    perRs: Number(s.loyaltyPointsPerRs ?? 0.01) || 0.01,
  };
}

export async function awardLoyaltyPoints(customerId: string, orderId: string, orderNumber: string, orderTotal: number) {
  const cfg = await loyaltyCfg();
  if (!cfg.enabled) return;
  // No double-awarding for the same order
  const existing = await prisma.loyaltyTransaction.findFirst({ where: { customerId, refType: "order", refId: orderId, type: "earned" } });
  if (existing) return;
  const points = Math.floor(orderTotal * cfg.perRs);
  if (points <= 0) return;
  await prisma.$transaction(async (tx) => {
    const c = await tx.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { increment: points } } });
    await tx.loyaltyTransaction.create({
      data: { customerId, points, type: "earned", reason: `Order ${orderNumber} delivered`, refType: "order", refId: orderId, balanceAfter: c.loyaltyPoints },
    });
  });
  notifyCustomer(customerId, "reward", `You earned ${points} loyalty points`, `Order ${orderNumber} delivered — thanks for shopping!`, "/account/wallet").catch(() => {});
}

export async function reverseLoyaltyPoints(customerId: string, orderId: string, orderNumber: string) {
  const earned = await prisma.loyaltyTransaction.findFirst({ where: { customerId, refType: "order", refId: orderId, type: "earned" } });
  if (!earned) return;
  const already = await prisma.loyaltyTransaction.findFirst({ where: { customerId, refType: "order", refId: orderId, type: "reversed" } });
  if (already) return;
  await prisma.$transaction(async (tx) => {
    const c = await tx.customer.findUnique({ where: { id: customerId }, select: { loyaltyPoints: true } });
    const deduct = Math.min(earned.points, c?.loyaltyPoints ?? 0); // never go negative
    if (deduct <= 0) return;
    const upd = await tx.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { decrement: deduct } } });
    await tx.loyaltyTransaction.create({
      data: { customerId, points: -deduct, type: "reversed", reason: `Order ${orderNumber} ${"cancelled/returned"}`, refType: "order", refId: orderId, balanceAfter: upd.loyaltyPoints },
    });
  });
}
