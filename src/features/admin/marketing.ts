"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, logAdminAction } from "@/features/admin/auth";
import { setSetting, setSecretSetting, getIntSetting } from "@/lib/settings";
import { forward } from "@/lib/events-forward";

type ActionResult = { ok: boolean; error?: string };
const ok: ActionResult = { ok: true };

// Plain-text keys — saved verbatim.
const PLAIN_KEYS = [
  "metaPixelId", "metaTestEventCode",
  "tiktokPixelId", "snapPixelId",
  "ga4MeasurementId", "gtmId",
  "googleAdsConversionId", "googleAdsLabel",
  "googleSiteVerification", "bingSiteVerification",
  "customHeadHtml", "analyticsRetentionDays",
];

// Secret keys — encrypted at rest; blank input keeps the stored value.
const SECRET_KEYS = [
  "metaCapiToken", "tiktokAccessToken", "snapAccessToken", "ga4ApiSecret",
];

export async function saveMarketingSettingsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("integrations");
  try {
    for (const key of PLAIN_KEYS) {
      const v = String(formData.get(key) ?? "");
      if (v !== "") await setSetting(key, v.trim());
    }
    for (const key of SECRET_KEYS) {
      const v = String(formData.get(key) ?? "").trim();
      if (v !== "") await setSecretSetting(key, v); // blank = keep existing secret
    }
    await logAdminAction(admin.id, "marketing.settings.save", "settings");
    revalidatePath("/admin/marketing");
    revalidatePath("/admin/integrations");
    return ok;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Save failed" };
  }
}

// Sends a real test event through the same ingest+forward pipeline, flagged
// isTest so delivery status shows in the event log. Meta receives it under
// test_event_code when metaTestEventCode is configured.
export async function sendTestEventAction(platform: string): Promise<ActionResult> {
  const admin = await requireAdmin("integrations");
  try {
    const eventId = `test_${platform}_${Date.now().toString(36)}`;
    const stored = await prisma.marketingEvent.create({
      data: {
        eventId, event: "PageView", isTest: true, page: "/admin/test",
        landingPage: "admin-test", consent: "granted",
      },
    });
    const results = await forward("PageView", eventId, stored);
    await prisma.marketingEvent.update({
      where: { id: stored.id },
      data: { forwarded: results, metaSent: results.meta === "ok" },
    });
    await logAdminAction(admin.id, "marketing.test", "settings", undefined, { platform, results });
    const target = results[platform];
    if (target === "ok") return ok;
    if (target) return { ok: false, error: `${platform}: ${target}` };
    return { ok: false, error: `${platform} is not configured — set credentials first` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Test failed" };
  }
}

// Retention cleanup — purge visitor/analytics rows older than the configured
// retention window (default 180 days).
export async function purgeAnalyticsAction(): Promise<ActionResult> {
  const admin = await requireAdmin("settings");
  try {
    const days = (await getIntSetting("analyticsRetentionDays", 180)) || 180;
    const cutoff = new Date(Date.now() - days * 86400000);
    const [sessions, events, marketing] = await prisma.$transaction([
      prisma.visitorSession.deleteMany({ where: { lastSeen: { lt: cutoff } } }),
      prisma.visitorEvent.deleteMany({ where: { createdAt: { lt: cutoff } } }),
      prisma.marketingEvent.deleteMany({ where: { createdAt: { lt: cutoff }, isTest: false } }),
    ]);
    await logAdminAction(admin.id, "analytics.purge", "settings", undefined, { days, sessions, events, marketing });
    return ok;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Purge failed" };
  }
}
