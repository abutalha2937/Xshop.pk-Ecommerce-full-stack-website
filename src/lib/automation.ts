import { prisma } from "@/lib/db";

// Workflow automation engine. Rules = trigger + condition + action, evaluated
// at hook points across the app. Dedup guarantee: AutomationRun has a unique
// (ruleId, entityId, triggerKey) constraint — a duplicate event can never
// execute the same action twice; the insert is caught and skipped.

export const AUTOMATION_TRIGGERS = [
  { key: "order_created", label: "Order created" },
  { key: "order_status", label: "Order status changes" },
  { key: "payment_failed", label: "Payment fails / is refunded" },
  { key: "low_stock", label: "Stock drops to threshold" },
  { key: "abandoned_cart", label: "Cart goes idle" },
  { key: "return_created", label: "Return request created" },
  { key: "stock_received", label: "Purchase order stock received" },
] as const;

export type TriggerKey = (typeof AUTOMATION_TRIGGERS)[number]["key"];

export const AUTOMATION_ACTIONS = [
  { key: "notify_admin", label: "Notify admin (notification log)" },
  { key: "log", label: "Log event (audit trail only)" },
] as const;

type Condition = { status?: string; threshold?: number; idleMinutes?: number };

function condOf(rule: { condition: unknown }): Condition {
  return (rule.condition as Condition) ?? {};
}

// Fire a trigger for an entity. Matching active rules each run once per
// (rule, entity, triggerKey) — duplicates are silently deduped by the DB.
export async function fireTrigger(trigger: TriggerKey, entityType: string, entityId: string, triggerKey: string, detail: string, conditionMatch?: Partial<Condition>) {
  const rules = await prisma.automationRule.findMany({ where: { trigger, isActive: true } });
  for (const rule of rules) {
    const cond = condOf(rule);
    // Condition filters — skip when the event doesn't satisfy the rule's condition
    if (cond.status && conditionMatch?.status !== cond.status) continue;
    if (cond.threshold != null && (conditionMatch?.threshold ?? Infinity) > cond.threshold) continue;
    try {
      const run = await prisma.automationRun.create({
        data: { ruleId: rule.id, entityType, entityId, triggerKey, detail },
      });
      await executeAction(rule.action, rule.actionData as { message?: string } | null, { entityType, entityId, triggerKey, detail });
    } catch {
      // unique-violation = already ran for this event — skip silently
    }
  }
}

async function executeAction(action: string, data: { message?: string } | null, ctx: { entityType: string; entityId: string; triggerKey: string; detail: string }) {
  if (action === "notify_admin") {
    await prisma.notificationLog.create({
      data: {
        channel: "admin", recipient: null, template: "automation",
        subject: data?.message ?? "Automation alert",
        body: `${ctx.detail} (${ctx.entityType} ${ctx.entityId})`,
        refType: ctx.entityType, refId: ctx.entityId, status: "queued",
      },
    });
  }
  // "log" — the AutomationRun row itself is the audit trail
}

// Lazy scheduler: evaluates carts idle beyond each rule's idleMinutes
// (default 30). Called on admin page loads — no cron needed.
export async function evaluateAbandonedCarts() {
  const rules = await prisma.automationRule.findMany({ where: { trigger: "abandoned_cart", isActive: true } });
  if (!rules.length) return;
  for (const rule of rules) {
    const idleMin = condOf(rule).idleMinutes ?? 30;
    const stale = new Date(Date.now() - idleMin * 60_000);
    const carts = await prisma.cart.findMany({
      where: { updatedAt: { lt: stale }, items: { some: {} }, recoveryStatus: { not: "recovered" } },
      select: { id: true }, take: 50,
    });
    for (const cart of carts) {
      await fireTrigger("abandoned_cart", "cart", cart.id, `abandoned_cart:${idleMin}m`, `Cart idle ${idleMin}+ min with items`);
    }
  }
}
