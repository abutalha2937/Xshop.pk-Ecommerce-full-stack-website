# XSHOP.PK — Pakistani Ecommerce Platform

A complete, production-oriented ecommerce platform for the Pakistani market. Fully database-driven — COD checkout, order operations, payments ledger, courier shipments, returns, notifications, marketing attribution, finance, staff RBAC, suppliers/purchase orders, CMS, and SEO — all managed from `/admin`.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** — brand system (red `#E31E24`, graphite `#202124`)
- **Prisma ORM + SQLite** (dev) — swap `DATABASE_URL` for PostgreSQL in prod
- **Server Actions** for mutations, JWT cookie sessions (`jose`), `bcryptjs` hashing
- Zod validation, Lucide icons

## Quick Start

```bash
npm install
cp .env.example .env        # set AUTH_SECRET + ADMIN_PASSWORD
npm run db:migrate          # apply migrations
npm run db:seed             # seed products, categories, cities, FAQs, coupons, admin
npm run dev                 # http://localhost:3000
```

Admin panel: `/admin/login` — `admin@xshop.pk` / value of `ADMIN_PASSWORD` (dev default `admin123`). **Change before production.**

Production: `npm run db:deploy && npm run build && npm start`

## Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLite `file:./dev.db` (dev) or `postgresql://...` (prod) |
| `AUTH_SECRET` | JWT signing secret — **required** in production (app refuses to boot without it) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL — drives sitemap, robots, JSON-LD, product feed, canonicals |
| `ADMIN_PASSWORD` | Seed-time admin password only |

Everything else (pixels, couriers, email/SMS, payment notes, tracking) is configured at runtime via **Admin → Integrations / Settings** — stored in `StoreSetting`, no env vars needed.

## Architecture

```
src/
  app/
    (site)/             # storefront — home, shop, category, product, cart, checkout,
                        # account, track-order, blog, faq, policies, corporate, support
    admin/(panel)/      # protected admin console (RBAC-enforced, permission-aware nav)
    admin/login/        # admin sign-in
    api/                # cart, search, track (CAPI ingest), webhooks/courier,
                        # admin/upload, admin/export/orders
    sitemap.xml  robots.txt  feed/products.xml
  components/           # storefront + admin UI (client components)
  features/             # server actions by domain — auth, cart, checkout,
                        # admin/{crud,payments,shipments,returns,finance,staff,suppliers}
  lib/                  # db, auth, settings, permissions, validation, rate-limit,
                        # notify, constants, redirects, analytics
prisma/
  schema.prisma         # 46 models
  migrations/           # 15 migrations
```

## Database Schema (52 models)

**Catalog** — `Product` (+ SKU/barcode/cost), `ProductImage`, `ProductVariant`, `ProductReel`, `Category` (self-nesting), `Brand`
**Orders** — `Order` (+ COD reconciliation, RTO & tags fields), `OrderItem` (price snapshots), `OrderStatusHistory`, `DraftOrder` (manual/draft orders)
**Money** — `Payment` (per-order ledger), `Refund`, `Expense`, `GiftCard`, `GiftCardTransaction`
**Fulfilment** — `Shipment` (courier + tracking), `WebhookLog` (courier push payloads)
**Customers** — `Customer` (+ tags/notes/block flag), `Address`, `Cart`, `CartItem`, `WishlistItem`
**Returns** — `RmaRequest` (approve → receive → inspect → restock → refund pipeline)
**Promotions** — `Coupon` (percent/fixed/free-shipping), `Review`
**Analytics** — `MarketingEvent` (deduped event log + forward results), `VisitorSession` (first+last-touch attribution, device, consent), `VisitorEvent` (funnel timeline), `AdInsight` (platform-reported spend/clicks)
**CMS** — `Page`, `Faq`, `BlogPost`, `HeroSlide`, `Banner`, `HomepageSection`, `MenuItem`, `Redirect` (301s), `MediaAsset` (uploads library)
**Automation** — `AutomationRule` (trigger → action config), `AutomationRun` (dedup'd execution log)
**Ops** — `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`, `InventoryLog`, `City` (courier/fee/ETA), `NotificationLog`
**Admin** — `AdminUser` (+ per-user permission overrides), `AuditLog`, `StoreSetting`
**Inbound** — `CorporateQuote`, `ContactMessage`, `NewsletterSubscriber`

## Storefront

- Homepage driven by DB `HomepageSection` records (hero, collections, new arrivals, trust strip, best sellers, FAQs) — reorderable/toggleable in admin
- Shop/category/search with filters, sort, pagination; predictive search API
- Product pages: gallery, variants, influencer reels, reviews, JSON-LD + breadcrumbs, related products
- Guest carts (cookie-keyed) + wishlist (guest + account)
- **COD checkout** — server re-prices everything, validates stock/coupon, city-based shipping + free-shipping threshold, transactional stock decrement, `InventoryLog` + status history + payment ledger + order confirmation notification
- Public order tracking (order # + phone), order success page
- Customer accounts: addresses, order history, wishlist
- Support: contact form, RMA form (linked to real orders), corporate quotes, FAQ, policies, blog
- SEO: sitemap.xml, robots.txt, canonicals, Product + Breadcrumb JSON-LD, 301 redirects, GSC/Bing verification
- Marketing: Meta/GA4/TikTok pixel events (deduped with server), UTM/click-ID capture → order attribution

## Admin Console (`/admin`)

**Shopify-style grouped sidebar** — collapsible sections (Orders → All/Drafts/Abandoned/Returns, Products → Collections/Inventory/POs/Gift cards/Reviews, Analytics, Marketing, Online Store) that auto-expand on the active page; permission-filtered; every mutation RBAC-checked server-side + audit-logged:

- **Dashboard** — date-range filter (7/30/90d), revenue/AOV/orders/customers KPIs, COD vs prepaid split, conversion, top products, 14-day chart, marketing/visitors/courier overview rows, **CSV export**
- **Global Search** (`/admin/search`) — one query across orders, customers, products (title/SKU/barcode), tracking numbers
- **Products** — CRUD, variants, ordered gallery, reels, specs, **barcode**, SEO, flags, bulk ops, CSV-ish import, duplicate, AI image tools (bg removal, mockups, URL ingest)
- **Categories** — nested, nav visibility, SEO
- **Orders** — status workflow w/ restock on cancel/return, **payment status control**, COD collect/settle tracking, **RTO** (reason + charges), courier assignment, internal notes, **order tags**, contact editing, **duplicate-order warnings**, bulk status updates, **transactions panel** (payments/refunds + **refund-to-store-credit**), **shipments panel**, **print invoice + packing slip**
- **Draft orders** (`/admin/drafts`) — manual order creation (custom items + customer + address), convert draft → real order
- **Customers** — segments (VIP/new/returning/inactive/**blocked**), tags/notes, full profile page w/ order history, **block/unblock** (blocked customers can't check out), **CSV export**
- **Gift cards** (`/admin/gift-cards`) — generate/issue cards, balance tracking, usage history (`GiftCardTransaction`), checkout redemption, refund-to-credit
- **Inventory** — logged stock adjustments
- **Suppliers** — supplier CRUD, **purchase orders** (draft → ordered → partial/received), receiving auto-increments stock + logs `InventoryLog`
- **Coupons** — percent / fixed / **free shipping**, min-order, usage limits, scheduling; Reviews moderation
- **Automation** (`/admin/automation`) — rule engine: triggers (order created/status-changed, payment failed, low stock, return created, PO stock received) → actions (notify/log), **dedup-guaranteed** — a rule can't re-fire on duplicate events
- **Reports** (`/admin/reports`) — BI hub w/ date ranges: sales, product/category performance, inventory valuation, stock movement, customer LTV, discounts, returns, RTO, supplier purchases, payment reconciliation — **CSV export per report**
- **Content & CMS** — pages, blog, FAQs, menus, homepage section toggles + ordering, **redirects manager**
- **Banners & Hero** — slides + placement banners
- **Media library** (`/admin/media`) — browsable `/uploads` grid, upload, delete, auto-syncs pre-existing files into `MediaAsset` records
- **Corporate & RMA** — quotes + full **returns workflow** (approve/reject/receive/inspect/restock/refund)
- **Finance** — P&L (revenue − COGS − refunds − expenses − RTO − gateway fees), **COD receivables** (uncollected + courier-unsettled), expense tracking
- **Marketing & Integrations** (`/admin/marketing`) — per-platform status cards (Meta/TikTok/Snap/GA4/GTM/Google Ads), **Test event** buttons firing real events through the forward pipeline, event delivery log w/ per-platform results, Merchant feed health (rejection warnings), encrypted credential storage
- **Visitors** (`/admin/visitors`) — **live dashboard** (5-min live, today, new vs returning, active carts, in-checkout), per-session device/source/UTM, **session timeline** (`/admin/visitors/[id]`) showing the full journey
- **Funnel** (`/admin/funnel`) — landed → viewed → carted → opened cart → checkout → shipping → payment → ordered, per-stage conversion + drop-off, friction diagnostics
- **Abandoned carts** (`/admin/abandoned`) — stale carts w/ value + contact info, one-click **recovery links** (`/recover/[token]` re-keys the cart cookie), recovery status pipeline, recovered→order tracking
- **Ad Performance** (`/admin/ads`) — platform-reported metrics vs **store-confirmed orders** side-by-side (never blended), ROAS, cost/order, manual spend entry per platform/campaign/adset
- **Traffic** (`/admin/traffic`) — sessions/carts/checkouts/orders/revenue per source (first-touch sessions, last-touch revenue), top campaigns, top landing pages
- **Shipping** (`/admin/shipping`) — per-courier status cards + **encrypted credential settings** (TCS/Leopards/M&P/Trax/PostEx), shipments board w/ manual status refresh, **COD reconciliation** (booked → collected → settled, outstanding), **RTO board** (rate, charges, reasons)
- **Integrations** — Meta Pixel + **CAPI token**, GA4, GTM, TikTok, GSC/Bing verification, custom head HTML
- **Settings** (`/admin/settings`) — store info, currency, shipping rules, COD/tax/guest-checkout toggles, domains, order prefix, notification providers, delivery cities + courier rates
- **Staff & Access** — staff CRUD, 8 roles w/ permission sets, per-user permission overrides, **login history**, audit log viewer
- **Settings** — store identity, WhatsApp, shipping, COD toggle, cities/couriers, notification providers

## Setup Guides

### Payment Gateways

**COD is live end-to-end.** Online gateways (JazzCash/EasyPaisa/PayFast/Raast) are schema-ready — `Payment`/`Refund` models + manual verification UI exist — but **no live gateway is wired because no merchant credentials were supplied**. To add one: implement its redirect/callback in `features/checkout`, write to `Payment`, and mark paid via the existing `verifyPaymentAction`. The admin Payments panel already displays every gateway transaction.

### Couriers / Tracking Sync

**Admin → Shipping** (`/admin/shipping`) manages everything: per-courier status cards (TCS/Leopards/M&P/Trax/PostEx), encrypted credential settings (`courier_<key>_api_key`, `_account_no`, `_origin`, `_service`, `_webhook_secret`), shipments board with manual status refresh + status dropdown, COD reconciliation (booked → collected → settled, outstanding), and the RTO board (rate, return charges, reasons).

- **Courier adapters** (`lib/couriers.ts`) — pluggable per-courier adapters with honest capability flags; they return a clear "not configured" error until real API credentials exist. No invented endpoints — add each courier's official API inside its adapter when credentials arrive.
- **Outbound API calls**: adapters are stubs pending courier credentials — booking from order pages currently records the shipment manually; the adapter interface (`bookShipment`/`pollStatus`/`testConnection`) is ready for each courier's real endpoints.
- Generic webhook receiver: `POST /api/webhooks/courier?source=tcs` — payload `{ "tracking": "CN123", "status": "in_transit" }`. Logs every payload to `WebhookLog`, maps statuses → shipment + order status, writes `OrderStatusHistory`.
- **Auth**: set `courier_<source>_webhook_secret` in StoreSetting (via Admin → Shipping), then couriers must send `X-Webhook-Secret: <secret>`. Timing-safe comparison.
- Status map covers: booked, pickup_scheduled, in_transit, out_for_delivery, delivered, failed_delivery, rto, cancelled. Extend `STATUS_MAP` in `api/webhooks/courier/route.ts` per courier docs.

### Notifications (Email / SMS / WhatsApp)

Provider abstraction in `lib/notify.ts` — every attempt logged to `NotificationLog`, sends only when credentials exist:

| Setting key | Purpose |
|---|---|
| `smtpUrl` | `smtp://user:pass@host:port` — order confirmations + status emails |
| `emailFrom` | Sender address |
| `smsProviderUrl` + `smsApiKey` | Generic SMS HTTP provider |
| `whatsappApiUrl` + `whatsappApiToken` | WhatsApp Business API |

Configure via **Admin → Settings**. Hooked into checkout (order confirmation) + every order status change.

### Marketing / Tracking

- **Client pixels** (Meta, GA4, TikTok, Snap, GTM, Google Ads): IDs in **Admin → Marketing**
- **Server-side ingest**: `POST /api/track` — deduped by shared `eventId` (browser + CAPI fire together), captures UTM/click IDs
- **Server-side forwarding** (`lib/events-forward.ts`) — Meta CAPI, TikTok Events API, Snap CAPI, GA4 Measurement Protocol; per-event forward results persisted on `MarketingEvent.forwarded`
- **Credentials**: secret keys (`metaCapiToken`, `tiktokAccessToken`, `snapAccessToken`, `ga4ApiSecret`) are **AES-GCM encrypted** via `lib/crypto.ts` and stored via `setSecretSetting` — masked to the browser, blank input keeps existing
- **Consent gating**: `xshop_consent` cookie (ConsentBanner) — `denied` → pixels not rendered server-side + no platform forwarding; first-party session tracking always runs
- **Order attribution**: `xshop_attr` first-touch (prefers `first_*`) + last-touch UTM stamped onto orders at checkout
- **Visitor analytics**: `VisitorTracker` fires `page_view` per navigation + 45s heartbeat; sessions upserted server-side (device/UA parsed once, set-once so generic UAs don't clobber)
- **Retention**: `analyticsRetentionDays` (default 180) — "Purge old data" on `/admin/marketing` deletes `VisitorSession`/`VisitorEvent`/non-test `MarketingEvent` rows older than the window
- **Google Merchant feed**: `GET /feed/products.xml` — submit to Merchant Center; feed health shown on `/admin/marketing`
- **Ad spend**: platform-reported spend/clicks/purchases recorded as `AdInsight` rows (manual entry on `/admin/ads` or API sync) — kept strictly separate from store-confirmed orders

### Staff Roles (RBAC)

8 roles in `lib/permissions.ts`: `admin` (everything), `manager`, `order_manager`, `inventory_manager`, `marketing_manager`, `accountant`, `support`, `staff` (read-only). Per-user overrides on `AdminUser.permissions`. Permission strings like `orders`, `orders.read`, `finance` — enforced server-side in every action via `requireAdmin("perm")`; sidebar auto-filters. Denied access renders a friendly "Access Restricted" boundary.

## Security Implemented

- httpOnly + SameSite=Lax + Secure(prod) JWT cookies; bcrypt hashing; separated admin/customer sessions
- **RBAC on every admin action** — `requireAdmin(perm)` throws on denial; page-level guards too
- Every admin mutation → `AuditLog` row; admin logins audited
- Server-side authoritative pricing/stock at checkout — client totals never trusted
- Zod validation on all inputs; parameterized Prisma (no SQL injection)
- **Rate limiting** on login/register/checkout/search/track/webhook/upload (in-memory fixed window — swap for Redis/Upstash multi-instance)
- **Uploads**: MIME + extension whitelist + **magic-byte sniffing** (scripts renamed to .png rejected), size caps, admin-only
- **Security headers**: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`
- Courier webhook: timing-safe `X-Webhook-Secret` verification, all payloads logged
- Cost price / customer PII never exposed to unauthenticated clients
- `AUTH_SECRET` required in production (dev-only fallback)

**Known limits**: in-memory rate limiter doesn't share across instances; no 2FA (consider IP allowlist/WAF); CSRF mitigated by SameSite=Lax + Server Actions origin checks.

## Testing Performed

- `npx tsc --noEmit` — clean
- `npm run build` — all routes compile (verified after every step)
- Route smoke: storefront `/`, `/shop`, `/cart`, `/track-order`, `/blog`, `/faq`, `/corporate`, `/support`, `/search`, `/sitemap.xml`, `/robots.txt`, `/feed/products.xml` → 200; `/checkout`, `/account` → 307 when no session; all 16 admin pages → 307 to login
- Courier webhook: test POST logged to `WebhookLog`, correct `processed:false` on unknown tracking, auth-fail path verified
- Track endpoint: `{deduped:true}` on repeat eventId, UTM/click-ID attribution stored
- Search rate limit: 429 after 60 req/min confirmed
- 301 redirect: `/product/test-old-slug` → 308 → `/shop` confirmed
- Security headers verified in live response
- Notification pipeline: `NotificationLog` rows written on checkout + status change

Not yet done: browser E2E suite, load test, pen test.

## Deployment

### SQLite → PostgreSQL (recommended for prod)

SQLite is fine for dev but can't handle concurrent writes. For production:

```bash
# 1. Provision Postgres, then:
DATABASE_URL="postgresql://user:pass@host:5432/xshop"
# 2. In prisma/schema.prisma: datasource db { provider = "postgresql" }
# 3. prisma migrate dev --name postgres  (or db push on a fresh DB)
# 4. Migrate data: pgloader / prisma db seed on the new DB
```

### Single VPS deploy

```bash
npm ci
cp .env.example .env          # fill AUTH_SECRET, NEXT_PUBLIC_SITE_URL, DATABASE_URL
npm run db:deploy && npm run db:seed
npm run build && npm start    # or pm2 / systemd
```

### Backup & Recovery

- **SQLite**: `sqlite3 data/prod.db ".backup backup.db"` (hot-safe) nightly cron; store outside web root
- **PostgreSQL**: `pg_dump -Fc` nightly → offsite (S3/Backblaze); test `pg_restore` quarterly
- **Uploads**: `public/uploads/` — include in file backups
- Retention: 30 daily + 12 monthly recommended

### Production Checklist

- [ ] `AUTH_SECRET` = long random string
- [ ] `ADMIN_PASSWORD` changed from default; default admin account rotated
- [ ] `DATABASE_URL` = PostgreSQL
- [ ] `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.com`
- [ ] HTTPS terminated (nginx/Caddy/Cloudflare) — `secure` cookies need it
- [ ] Admin → Settings: store name, WhatsApp, shipping fee/threshold, COD toggle, cities
- [ ] Admin → Integrations: pixel IDs, `metaCapiToken`, GSC verification
- [ ] Admin → Settings: notification provider credentials (email/SMS/WhatsApp)
- [ ] Courier webhook secrets configured per courier
- [ ] Staff accounts created with least-privilege roles; default admin access restricted
- [ ] Redirects imported for any migrated URLs
- [ ] Merchant Center product feed submitted
- [ ] Nightly DB backup cron + offsite copy verified
- [ ] Rate limiter → Redis/Upstash if multi-instance
- [ ] WAF/IP-allowlist on `/admin` recommended

**Do not deploy or change DNS without explicit authorization.**
