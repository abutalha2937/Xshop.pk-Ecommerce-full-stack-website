"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string };
const ok: ActionResult = { ok: true };

export async function saveAutomationRuleAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  try {
    const id = String(formData.get("id") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const trigger = String(formData.get("trigger") ?? "").trim();
    const action = String(formData.get("action") ?? "").trim();
    if (!name || !trigger || !action) return { ok: false, error: "Name, trigger and action required" };

    const condition: Record<string, unknown> = {};
    const status = String(formData.get("condStatus") ?? "").trim();
    const threshold = formData.get("condThreshold");
    const idleMinutes = formData.get("condIdleMinutes");
    if (status) condition.status = status;
    if (threshold && Number(threshold) >= 0) condition.threshold = Number(threshold);
    if (idleMinutes && Number(idleMinutes) > 0) condition.idleMinutes = Number(idleMinutes);

    const actionData: Record<string, unknown> = {};
    const message = String(formData.get("actionMessage") ?? "").trim();
    if (message) actionData.message = message;

    if (id) {
      await prisma.automationRule.update({ where: { id }, data: { name, trigger, action, condition: condition as object, actionData: actionData as object } });
    } else {
      await prisma.automationRule.create({ data: { name, trigger, action, condition: condition as object, actionData: actionData as object } });
    }
    await logAdminAction(admin.id, id ? "automation.update" : "automation.create", "automationRule", id || undefined);
    revalidatePath("/admin/automation");
    return ok;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed" };
  }
}

export async function toggleAutomationRuleAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  const rule = await prisma.automationRule.findUnique({ where: { id } });
  if (!rule) return { ok: false, error: "Not found" };
  await prisma.automationRule.update({ where: { id }, data: { isActive: !rule.isActive } });
  await logAdminAction(admin.id, "automation.toggle", "automationRule", id, { isActive: !rule.isActive });
  revalidatePath("/admin/automation");
  return ok;
}

export async function deleteAutomationRuleAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  await prisma.automationRule.delete({ where: { id } });
  await logAdminAction(admin.id, "automation.delete", "automationRule", id);
  revalidatePath("/admin/automation");
  return ok;
}
