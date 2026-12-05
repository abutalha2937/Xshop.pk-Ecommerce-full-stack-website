import { getSetting, getSecretSetting } from "@/lib/settings";

// Server-side event forwarding — Meta CAPI, TikTok Events API, Snap CAPI,
// GA4 Measurement Protocol. Each result lands in the returned map and is
// persisted on MarketingEvent.forwarded for the delivery log.

export async function forward(event: string, eventId: string, stored: { createdAt: Date; value: number | null; productId: string | null; landingPage: string | null }) {
  const fwdResults: Record<string, string> = {};
  const [metaPixel, capiToken, testCode, ttPixel, ttToken, snapPixel, snapToken, gaId, gaSecret] = await Promise.all([
    getSetting("metaPixelId"), getSecretSetting("metaCapiToken"), getSetting("metaTestEventCode"),
    getSetting("tiktokPixelId"), getSecretSetting("tiktokAccessToken"),
    getSetting("snapPixelId"), getSecretSetting("snapAccessToken"),
    getSetting("ga4MeasurementId"), getSecretSetting("ga4ApiSecret"),
  ]);
  const time = Math.floor(stored.createdAt.getTime() / 1000);
  const attempts: Promise<void>[] = [];

  if (metaPixel && capiToken) {
    attempts.push((async () => {
      try {
        const r = await fetch(`https://graph.facebook.com/v19.0/${metaPixel}/events?access_token=${capiToken}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: [{
              event_name: event, event_time: time, event_id: eventId, action_source: "website",
              event_source_url: stored.landingPage ?? undefined,
              custom_data: { value: stored.value ?? undefined, currency: "PKR", content_ids: stored.productId ? [stored.productId] : undefined },
            }],
            ...(testCode ? { test_event_code: testCode } : {}),
          }),
        });
        fwdResults.meta = r.ok ? "ok" : `err:${r.status}`;
      } catch { fwdResults.meta = "err:network"; }
    })());
  }

  if (ttPixel && ttToken) {
    attempts.push((async () => {
      try {
        const r = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", {
          method: "POST", headers: { "Content-Type": "application/json", "Access-Token": ttToken },
          body: JSON.stringify({
            event_source: "web", event_source_id: ttPixel,
            data: [{ event: event, event_time: time, event_id: eventId, properties: { value: stored.value ?? undefined, currency: "PKR", content_id: stored.productId ?? undefined } }],
          }),
        });
        fwdResults.tiktok = r.ok ? "ok" : `err:${r.status}`;
      } catch { fwdResults.tiktok = "err:network"; }
    })());
  }

  if (snapPixel && snapToken) {
    attempts.push((async () => {
      try {
        const r = await fetch("https://tr.snapchat.com/v3/conversion", {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${snapToken}` },
          body: JSON.stringify({
            data: [{
              event_name: event, event_time: time, event_id: eventId, action_source: "WEB",
              pixel_id: snapPixel,
              custom_data: { value: stored.value ?? undefined, currency: "PKR", content_ids: stored.productId ? [stored.productId] : undefined },
            }],
          }),
        });
        fwdResults.snap = r.ok ? "ok" : `err:${r.status}`;
      } catch { fwdResults.snap = "err:network"; }
    })());
  }

  if (gaId && gaSecret) {
    const GA_MAP: Record<string, string> = { PageView: "page_view", ViewContent: "view_item", Search: "search", AddToCart: "add_to_cart", RemoveFromCart: "remove_from_cart", ViewCart: "view_cart", InitiateCheckout: "begin_checkout", AddShippingInfo: "add_shipping_info", AddPaymentInfo: "add_payment_info", Purchase: "purchase" };
    attempts.push((async () => {
      try {
        const r = await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${gaId}&api_secret=${gaSecret}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: eventId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 40) || "server", events: [{ name: GA_MAP[event] ?? event.toLowerCase(), params: { value: stored.value ?? undefined, currency: "PKR", item_id: stored.productId ?? undefined } }] }),
        });
        fwdResults.ga4 = r.ok ? "ok" : `err:${r.status}`;
      } catch { fwdResults.ga4 = "err:network"; }
    })());
  }

  await Promise.allSettled(attempts);
  return fwdResults;
}
