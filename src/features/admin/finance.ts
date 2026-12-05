"use server";

import { revalidatePath } from "next/cache";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "./auth";

type ActionResult = { ok: boolean; error?: string };
const ok = { ok: true } as const;


export async function addExpenseAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  const category = String(formData.get("category") ?? "other");
  if (!EXPENSE_CATEGORIES.includes(category as (typeof EXPENSE_CATEGORIES)[number])) return { ok: false, error: "Invalid category" };
  const amount = parseInt(String(formData.get("amount") ?? ""), 10);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Invalid amount" };
  const spentAtRaw = String(formData.get("spentAt") ?? "");
  await prisma.expense.create({
    data: {
      category,
      amount,
      note: String(formData.get("note") ?? "") || null,
      spentAt: spentAtRaw ? new Date(spentAtRaw) : new Date(),
    },
  });
  await logAdminAction(admin.id, "expense.create", "expense", undefined, { category, amount });
  revalidatePath("/admin/finance");
  return ok;
}

export async function deleteExpenseAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("finance");
  await prisma.expense.delete({ where: { id } });
  await logAdminAction(admin.id, "expense.delete", "expense", id);
  revalidatePath("/admin/finance");
  return ok;
}
