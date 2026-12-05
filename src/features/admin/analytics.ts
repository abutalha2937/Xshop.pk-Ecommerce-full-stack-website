"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "@/features/admin/auth";
import { getSetting } from "@/lib/settings";

type ActionResult = { ok: boolean; error?: string; url?: string };

// Creates (or returns existing) recovery link for an abandoned cart.
// The link re-keys the visitor's cart cookie to this cart on open.
export async function createRecoveryLinkAction(cartId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  try {
    const cart = await prisma.cart.findUnique({ where: { id: cartId }, include: { items: true } });
    if (!cart || cart.items.length === 0) return { ok: false, error: "Cart is empty" };
    const token = cart.recoveryToken ?? crypto.randomBytes(16).toString("hex");
    if (!cart.recoveryToken || cart.recoveryStatus === "none") {
      await prisma.cart.update({ where: { id: cartId }, data: { recoveryToken: token, recoveryStatus: "link_created" } });
    }
    const base = (await getSetting("siteUrl")) || process.env.NEXT_PUBLIC_SITE_URL || "";
    await logAdminAction(admin.id, "cart.recovery_link", "cart", cartId);
    revalidatePath("/admin/abandoned");
    return { ok: true, url: `${base}/recover/${token}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed" };
  }
}

export async function markRecoverySentAction(cartId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  await prisma.cart.update({ where: { id: cartId }, data: { recoveryStatus: "sent" } });
  await logAdminAction(admin.id, "cart.recovery_sent", "cart", cartId);
  revalidatePath("/admin/abandoned");
  return { ok: true };
}

export async function markCartRecoveredAction(cartId: string): Promise<ActionResult> {
  const admin = await requireAdmin("orders");
  await prisma.cart.update({ where: { id: cartId }, data: { recoveryStatus: "recovered", recoveredAt: new Date() } });
  await logAdminAction(admin.id, "cart.recovered", "cart", cartId);
  revalidatePath("/admin/abandoned");
  return { ok: true };
}

// ---------- Ad platform metrics (platform-reported, entered manually or via API) ----------

export async function addAdInsightAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("reports");
  try {
    const platform = String(formData.get("platform") ?? "");
    if (!["meta", "google", "tiktok", "snap"].includes(platform)) return { ok: false, error: "Pick a platform" };
    await prisma.adInsight.create({
      data: {
        platform,
        date: new Date(String(formData.get("date") ?? Date.now())),
        campaign: String(formData.get("campaign") ?? "").trim() || null,
        adset: String(formData.get("adset") ?? "").trim() || null,
        spend: Math.round(Number(formData.get("spend") ?? 0)),
        impressions: Math.round(Number(formData.get("impressions") ?? 0)),
        clicks: Math.round(Number(formData.get("clicks") ?? 0)),
        purchases: Math.round(Number(formData.get("purchases") ?? 0)),
        revenue: Math.round(Number(formData.get("revenue") ?? 0)),
        source: "manual",
      },
    });
    await logAdminAction(admin.id, "ads.insight.add", "ad_insight");
    revalidatePath("/admin/ads");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed" };
  }
}

export async function deleteAdInsightAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin("reports");
  await prisma.adInsight.delete({ where: { id } });
  await logAdminAction(admin.id, "ads.insight.delete", "ad_insight", id);
  revalidatePath("/admin/ads");
  return { ok: true };
}
