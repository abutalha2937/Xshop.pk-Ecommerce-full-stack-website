// Client-side ecommerce event tracking. Fires events to every configured
// provider — no-ops silently when a pixel isn't installed. Each event carries
// a shared eventId sent to Meta (browser) AND /api/track (server) so the two
// dedupe into one conversion.

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    ttq?: { track: (event: string, data?: Record<string, unknown>) => void };
    dataLayer?: unknown[];
  }
}

const CURRENCY = "PKR";

export type TrackItem = { id: string; name: string; price: number; qty: number; variant?: string | null };

function gaItems(items: TrackItem[]) {
  return items.map((i) => ({
    item_id: i.id,
    item_name: i.name,
    item_variant: i.variant ?? undefined,
    price: i.price,
    quantity: i.qty,
  }));
}

function eventId() {
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function readAttr(): Record<string, string> {
  try {
    const m = document.cookie.match(/(?:^|; )xshop_attr=([^;]*)/);
    return m ? JSON.parse(decodeURIComponent(m[1])) : {};
  } catch {
    return {};
  }
}

// First-party session cookies — vid = visitor (1y), sid = session (30min rolling).
// Written client-side so sendBeacon can read them without response headers.
function ensureId(name: string, maxAgeSec: number): string {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  let id = m?.[1];
  if (!id) {
    id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  }
  document.cookie = `${name}=${id}; path=/; max-age=${maxAgeSec}; samesite=lax`;
  return id;
}

export function getSessionIds() {
  return { visitorId: ensureId("xshop_vid", 365 * 86400), sessionId: ensureId("xshop_sid", 1800) };
}

export function getConsent(): string {
  const m = document.cookie.match(/(?:^|; )xshop_consent=([^;]*)/);
  return m?.[1] === "granted" || m?.[1] === "denied" ? m[1] : "unknown";
}

export function marketingConsentGranted() {
  return getConsent() !== "denied";
}

// Mirror the event server-side (deduped by eventId, forwarded to configured
// platforms when consent allows). Carries session ids for visitor analytics.
function sendServer(payload: { eventId: string; event: string; value?: number; productId?: string; orderId?: string }) {
  try {
    const { visitorId, sessionId } = getSessionIds();
    const body = JSON.stringify({
      ...payload,
      attr: readAttr(),
      visitorId,
      sessionId,
      page: location.pathname,
      consent: getConsent(),
      ua: navigator.userAgent,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    // never break UX for analytics
  }
}

// Page view + heartbeat — fired by <VisitorTracker> on navigation.
export function trackPageView(page?: string) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  mkt && window.fbq?.("track", "PageView", {}, { eventID: eid });
  mkt && window.gtag?.("event", "page_view", { page_path: page ?? location.pathname });
  sendServer({ eventId: eid, event: "PageView" });
}

export function trackHeartbeat() {
  try {
    const { visitorId, sessionId } = getSessionIds();
    const body = JSON.stringify({ eventId: eventId(), event: "Heartbeat", attr: readAttr(), visitorId, sessionId, page: location.pathname, consent: getConsent(), ua: navigator.userAgent });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
  } catch { /* noop */ }
}

export function trackViewItem(item: { id: string; name: string; price: number }) {
  const value = item.price;
  const eid = eventId();
  const mkt = marketingConsentGranted();
  window.fbq?.("track", "ViewContent", {
    content_ids: [item.id],
    content_name: item.name,
    content_type: "product",
    value,
    currency: CURRENCY,
  }, { eventID: eid });
  mkt && window.gtag?.("event", "view_item", {
    currency: CURRENCY,
    value,
    items: [{ item_id: item.id, item_name: item.name, price: item.price, quantity: 1 }],
  });
  mkt && window.ttq?.track("ViewContent", { content_id: item.id, content_name: item.name, value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "ViewContent", value, productId: item.id });
}

export function trackAddToCart(items: TrackItem[]) {
  const value = items.reduce((s, i) => s + i.price * i.qty, 0);
  const eid = eventId();
  const mkt = marketingConsentGranted();
  window.fbq?.("track", "AddToCart", {
    content_ids: items.map((i) => i.id),
    content_name: items[0]?.name,
    content_type: "product",
    value,
    currency: CURRENCY,
  }, { eventID: eid });
  mkt && window.gtag?.("event", "add_to_cart", { currency: CURRENCY, value, items: gaItems(items) });
  mkt && window.ttq?.track("AddToCart", { content_type: "product", value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "AddToCart", value, productId: items[0]?.id });
}

export function trackViewCart(items: TrackItem[], value: number) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  mkt && window.gtag?.("event", "view_cart", { currency: CURRENCY, value, items: gaItems(items) });
  sendServer({ eventId: eid, event: "ViewCart", value });
}

export function trackAddShippingInfo(items: TrackItem[], value: number) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  mkt && window.fbq?.("trackCustom", "AddShippingInfo", { value, currency: CURRENCY }, { eventID: eid });
  mkt && window.gtag?.("event", "add_shipping_info", { currency: CURRENCY, value, items: gaItems(items) });
  mkt && window.ttq?.track("AddShippingInfo", { value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "AddShippingInfo", value });
}

export function trackAddPaymentInfo(items: TrackItem[], value: number) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  mkt && window.fbq?.("track", "AddPaymentInfo", { value, currency: CURRENCY }, { eventID: eid });
  mkt && window.gtag?.("event", "add_payment_info", { currency: CURRENCY, value, items: gaItems(items) });
  mkt && window.ttq?.track("AddPaymentInfo", { value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "AddPaymentInfo", value });
}

export function trackBeginCheckout(items: TrackItem[], value: number) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  window.fbq?.("track", "InitiateCheckout", {
    content_ids: items.map((i) => i.id),
    num_items: items.reduce((s, i) => s + i.qty, 0),
    value,
    currency: CURRENCY,
  }, { eventID: eid });
  mkt && window.gtag?.("event", "begin_checkout", { currency: CURRENCY, value, items: gaItems(items) });
  mkt && window.ttq?.track("InitiateCheckout", { value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "InitiateCheckout", value });
}

export function trackPurchase(orderId: string, items: TrackItem[], value: number) {
  const eid = eventId();
  const mkt = marketingConsentGranted();
  window.fbq?.("track", "Purchase", {
    content_ids: items.map((i) => i.id),
    content_type: "product",
    num_items: items.reduce((s, i) => s + i.qty, 0),
    value,
    currency: CURRENCY,
    order_id: orderId,
  }, { eventID: eid });
  mkt && window.gtag?.("event", "purchase", {
    transaction_id: orderId,
    currency: CURRENCY,
    value,
    items: gaItems(items),
  });
  mkt && window.ttq?.track("CompletePayment", { content_type: "product", value, currency: CURRENCY });
  sendServer({ eventId: eid, event: "Purchase", value, orderId });
}
