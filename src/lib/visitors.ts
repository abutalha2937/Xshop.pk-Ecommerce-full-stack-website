import { prisma } from "@/lib/db";
import { parseUA } from "@/lib/ua";

// First-party visitor tracking. Session IDs come from first-party cookies
// (xshop_vid = long-lived visitor, xshop_sid = 30-min session) — set client-side
// and sent with each beacon. Anonymous: no IP, no fingerprinting beyond UA.

type TrackIn = {
  sessionId: string;
  visitorId?: string;
  type: string;            // page_view | product_view | add_to_cart | initiate_checkout | purchase | heartbeat | ...
  page?: string;
  productId?: string;
  value?: number;
  meta?: Record<string, unknown>;
  attr?: Record<string, string>;   // xshop_attr contents (utm, click ids, landing, referrer)
  consent?: string;
  ua?: string;
  geo?: () => Promise<{ country: string | null; city: string | null }>;  // lazy — only invoked when needed
};

const SOURCE_DEFAULT = /^utm_|fbclid|gclid|ttclid|sncid/;

export async function recordVisitorEvent(input: TrackIn): Promise<void> {
  if (!input.sessionId || input.sessionId.length > 80) return;
  const now = new Date();
  const attr = input.attr ?? {};
  const ua = input.ua ? parseUA(input.ua) : { deviceType: null, browser: null, os: null };

  const existing = await prisma.visitorSession.findUnique({ where: { sessionId: input.sessionId } });
  let geoCache: Promise<{ country: string | null; city: string | null }> | null = null;
  const getGeo = () => (geoCache ??= input.geo ? input.geo() : Promise.resolve({ country: null, city: null }));

  if (!existing) {
    // First-touch attribution — set once at session creation, never overwritten.
    const firstSource = attr.utm_source || (attr.fbclid ? "facebook" : attr.gclid ? "google" : attr.ttclid ? "tiktok" : null);
    const firstUtm = {
      utmSource: firstSource,
      utmMedium: attr.utm_medium ?? null,
      utmCampaign: attr.utm_campaign ?? null,
      utmContent: attr.utm_content ?? null,
      utmTerm: attr.utm_term ?? null,
    };
    await prisma.visitorSession.create({
      data: {
        sessionId: input.sessionId,
        visitorId: input.visitorId ?? null,
        landingPage: attr.landingPage || input.page || null,
        currentPage: input.page ?? null,
        referrer: attr.referrer ?? null,
        ...(await getGeo()),
        ...firstUtm,
        lastUtmSource: firstUtm.utmSource,
        lastUtmMedium: firstUtm.utmMedium,
        lastUtmCampaign: firstUtm.utmCampaign,
        clickIds: { fbclid: attr.fbclid, gclid: attr.gclid, ttclid: attr.ttclid },
        ...ua,
        consent: input.consent ?? "unknown",
        pageCount: input.type === "page_view" ? 1 : 0,
        lastSeen: now,
      },
    });
  } else {
    const isPageView = input.type === "page_view";
    const hasNewCampaign = !!attr.utm_source || Object.keys(attr).some((k) => SOURCE_DEFAULT.test(k));
    // Geo is set once — sessions created before geo was wired get one retry
    // per page_view until populated (bounded by session lifetime).
    const geo = existing.country === null && isPageView ? await getGeo() : null;
    await prisma.visitorSession.update({
      where: { sessionId: input.sessionId },
      data: {
        lastSeen: now,
        previousPage: isPageView ? existing.currentPage : undefined,
        currentPage: isPageView ? input.page ?? existing.currentPage : undefined,
        pageCount: isPageView ? { increment: 1 } : undefined,
        // Last-touch: update only when a fresh campaign arrives; first-touch untouched.
        lastUtmSource: hasNewCampaign ? (attr.utm_source ?? existing.lastUtmSource) : undefined,
        lastUtmMedium: hasNewCampaign ? (attr.utm_medium ?? null) : undefined,
        lastUtmCampaign: hasNewCampaign ? (attr.utm_campaign ?? null) : undefined,
        consent: input.consent ?? existing.consent,
        hasCart: input.type === "add_to_cart" ? true : input.type === "view_cart" ? true : undefined,
        inCheckout: input.type === "initiate_checkout" || input.type === "add_shipping" || input.type === "add_payment" ? true : undefined,
        ordered: input.type === "purchase" ? true : undefined,
        // Device fields are set once at creation — a later generic UA (curl,
        // proxies, headless retries) must not clobber the real device info.
        deviceType: existing.deviceType ?? ua.deviceType,
        browser: existing.browser ?? ua.browser,
        os: existing.os ?? ua.os,
        country: geo?.country ?? undefined,
        city: geo?.city ?? undefined,
        referrer: existing.referrer ?? attr.referrer ?? undefined,
      },
    });
  }

  if (input.type !== "heartbeat") {
    await prisma.visitorEvent.create({
      data: {
        sessionId: input.sessionId,
        type: input.type,
        page: input.page ?? null,
        productId: input.productId ?? null,
        value: Number.isFinite(input.value) ? Math.round(input.value as number) : null,
        meta: input.meta as object | undefined,
      },
    });
  }
}

// Called at checkout — stamp order attribution + mark session converted.
export async function markSessionOrdered(sessionId: string | undefined, orderId: string): Promise<void> {
  if (!sessionId) return;
  await prisma.visitorSession.updateMany({
    where: { sessionId },
    data: { ordered: true, orderId, inCheckout: false },
  }).catch(() => {});
}
