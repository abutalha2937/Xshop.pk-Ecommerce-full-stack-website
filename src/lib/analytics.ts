// Client-side ecommerce event tracking. Fires events to every configured
// provider — no-ops silently when a pixel isn't installed.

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

export function trackViewItem(item: { id: string; name: string; price: number }) {
  const value = item.price;
  window.fbq?.("track", "ViewContent", {
    content_ids: [item.id],
    content_name: item.name,
    content_type: "product",
    value,
    currency: CURRENCY,
  });
  window.gtag?.("event", "view_item", {
    currency: CURRENCY,
    value,
    items: [{ item_id: item.id, item_name: item.name, price: item.price, quantity: 1 }],
  });
  window.ttq?.track("ViewContent", { content_id: item.id, content_name: item.name, value, currency: CURRENCY });
}

export function trackAddToCart(items: TrackItem[]) {
  const value = items.reduce((s, i) => s + i.price * i.qty, 0);
  window.fbq?.("track", "AddToCart", {
    content_ids: items.map((i) => i.id),
    content_name: items[0]?.name,
    content_type: "product",
    value,
    currency: CURRENCY,
  });
  window.gtag?.("event", "add_to_cart", { currency: CURRENCY, value, items: gaItems(items) });
  window.ttq?.track("AddToCart", { content_type: "product", value, currency: CURRENCY });
}

export function trackBeginCheckout(items: TrackItem[], value: number) {
  window.fbq?.("track", "InitiateCheckout", {
    content_ids: items.map((i) => i.id),
    num_items: items.reduce((s, i) => s + i.qty, 0),
    value,
    currency: CURRENCY,
  });
  window.gtag?.("event", "begin_checkout", { currency: CURRENCY, value, items: gaItems(items) });
  window.ttq?.track("InitiateCheckout", { value, currency: CURRENCY });
}

export function trackPurchase(orderId: string, items: TrackItem[], value: number) {
  window.fbq?.("track", "Purchase", {
    content_ids: items.map((i) => i.id),
    content_type: "product",
    num_items: items.reduce((s, i) => s + i.qty, 0),
    value,
    currency: CURRENCY,
    order_id: orderId,
  });
  window.gtag?.("event", "purchase", {
    transaction_id: orderId,
    currency: CURRENCY,
    value,
    items: gaItems(items),
  });
  window.ttq?.track("CompletePayment", { content_type: "product", value, currency: CURRENCY });
}
