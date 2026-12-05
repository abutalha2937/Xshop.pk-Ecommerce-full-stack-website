import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { recordVisitorEvent } from "@/lib/visitors";
import { forward } from "@/lib/events-forward";
import { geoForRequest } from "@/lib/geo";

// Server-side event ingest. Browser events post here with a shared eventId so
// pixel and server events dedupe (the same eventId is also sent to Meta).
// Configured platforms are forwarded server→server (CAPI/Events API/Measurement
// Protocol); every forward result is recorded on the event's `forwarded` JSON.
// Consent: denied → events are still stored first-party but never forwarded.

const ALLOWED = ["PageView", "ViewContent", "Search", "AddToCart", "RemoveFromCart", "ViewCart", "InitiateCheckout", "AddShippingInfo", "AddPaymentInfo", "Purchase", "CompleteRegistration", "Lead", "Heartbeat"];

type Incoming = {
  eventId?: string;
  event?: string;
  value?: number;
  productId?: string;
  orderId?: string;
  page?: string;
  sessionId?: string;
  visitorId?: string;
  consent?: string;
  ua?: string;
  attr?: Record<string, string>;
  isTest?: boolean;
};

export async function POST(req: NextRequest) {
  if (!(await rateLimit("track", 120, 60_000))) {
    return NextResponse.json({ ok: false, error: "Rate limited" }, { status: 429 });
  }
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 64 * 1024) {
    return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
  }
  let body: Incoming;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const event = String(body.event ?? "");
  if (!ALLOWED.includes(event)) return NextResponse.json({ ok: false, error: "Unknown event" }, { status: 400 });

  // --- Visitor session tracking (first-party, consent-independent) ---
  const TYPE_MAP: Record<string, string> = {
    PageView: "page_view", ViewContent: "product_view", Search: "search", AddToCart: "add_to_cart",
    RemoveFromCart: "remove_from_cart", ViewCart: "view_cart", InitiateCheckout: "initiate_checkout",
    AddShippingInfo: "add_shipping", AddPaymentInfo: "add_payment", Purchase: "purchase",
    Lead: "lead", CompleteRegistration: "register", Heartbeat: "heartbeat",
  };
  if (body.sessionId) {
    try {
      await recordVisitorEvent({
        sessionId: body.sessionId,
        visitorId: body.visitorId,
        type: TYPE_MAP[event] ?? event.toLowerCase(),
        page: body.page,
        productId: body.productId,
        value: body.value,
        attr: body.attr,
        consent: body.consent,
        ua: body.ua ?? req.headers.get("user-agent") ?? undefined,
        geo: () => geoForRequest(req),
      });
    } catch {
      // visitor tracking never blocks marketing ingest
    }
  }

  const eventId = String(body.eventId ?? "");
  if (!eventId || event === "Heartbeat") return NextResponse.json({ ok: true });

  // Dedup — same eventId only stored once (browser retry/pixel+server double-fire safe)
  const existing = await prisma.marketingEvent.findUnique({ where: { eventId } });
  if (existing) return NextResponse.json({ ok: true, deduped: true });

  const attr = body.attr ?? {};
  const consent = body.consent === "granted" || body.consent === "denied" ? body.consent : "unknown";
  const stored = await prisma.marketingEvent.create({
    data: {
      eventId,
      event,
      value: Number.isFinite(body.value) ? Math.round(body.value as number) : null,
      productId: body.productId ?? null,
      orderId: body.orderId ?? null,
      sessionId: body.sessionId ?? null,
      page: body.page ?? null,
      utmSource: attr.utm_source ?? null,
      utmMedium: attr.utm_medium ?? null,
      utmCampaign: attr.utm_campaign ?? null,
      utmContent: attr.utm_content ?? null,
      utmTerm: attr.utm_term ?? null,
      clickIds: { fbclid: attr.fbclid, gclid: attr.gclid, ttclid: attr.ttclid },
      landingPage: attr.landingPage ?? null,
      referrer: attr.referrer ?? null,
      consent,
      isTest: body.isTest === true,
    },
  });

  // Platform forwarding — skipped entirely when consent is denied.
  if (consent !== "denied") {
    const results = await forward(event, eventId, stored);
    if (Object.keys(results).length) {
      await prisma.marketingEvent.update({
        where: { id: stored.id },
        data: { forwarded: results, metaSent: results.meta === "ok" ? true : undefined },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
