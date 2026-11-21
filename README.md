# XSHOP.PK — Pakistani Ecommerce Platform

A production-oriented ecommerce platform for the Pakistani market, built with the supplied XSHOP HTML theme as the design foundation. Fully database-driven — no localStorage "fake backend".

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** — brand system from the original theme (red `#E31E24`, graphite `#202124`)
- **Prisma ORM + SQLite** — single-file database, zero external services required
- **Server Actions** for mutations, JWT cookie sessions (`jose`), `bcryptjs` password hashing
- Zod validation, Lucide icons

## Quick Start

```bash
npm install
cp .env.example .env        # set AUTH_SECRET + ADMIN_PASSWORD
npm run db:migrate          # apply migrations
npm run db:seed             # seed 32 products, categories, cities, FAQs, coupons, admin
npm run dev                 # http://localhost:3000
```

Admin panel: `http://localhost:3000/admin/login` — default `admin@xshop.pk` / value of `ADMIN_PASSWORD` (dev default: `admin123`). **Change it before production.**

Production:

```bash
npm run build && npm run start
# or: npm run db:deploy && npm run build && npm start
```

## Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `file:./dev.db` (relative to `prisma/`) |
| `AUTH_SECRET` | JWT signing secret — **must** be a long random string in production |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for sitemap/robots (e.g. `https://xshop.pk`) |
| `ADMIN_PASSWORD` | Seed-time admin password only |

## Architecture

```
src/
  app/                  # App Router pages (storefront + /admin + /api)
    admin/(panel)/      # Protected admin console (auth enforced in layout)
    admin/login/        # Admin sign-in
    api/cart|search/    # JSON endpoints for cart badge + predictive search
  components/
    layout/  cart/  products/  homepage/  shop/  checkout/
    account/  track/  support/  admin/     # feature UI
  features/             # Server actions grouped by domain
    auth/ cart/ checkout/ wishlist/ reviews/ support/ admin/
  lib/                  # db, auth (JWT sessions), cart, settings, validation, rate-limit
  store/                # Client-side cart UI store (zustand-free, cookie-synced)
prisma/
  schema.prisma         # 20+ models: catalog, orders, customers, CMS, admin
  migrations/  seed.ts  # seed extracts the original theme's data
reference/              # original single-file HTML theme (design source)
scripts/extract-theme-data.mjs  # theme → JSON extractor used for seeding
```

### Data model highlights

`Product` (+ `ProductImage`, `ProductVariant`, JSON `specs`), `Category` (self-nesting), `Order` (+ `OrderItem` snapshots, `OrderStatusHistory`), `Customer`/`Address`, `Cart`/`CartItem`, `WishlistItem`, `Coupon`, `Review`, `Page`, `Faq`, `BlogPost`, `HeroSlide`, `Banner`, `HomepageSection`, `MenuItem`, `City` (courier/fee/ETA), `CorporateQuote`, `RmaRequest`, `ContactMessage`, `NewsletterSubscriber`, `AdminUser`, `AuditLog`, `StoreSetting`.

## Storefront features

- Homepage driven by DB `HomepageSection` records (hero carousel, collections, new arrivals, trust strip, best sellers, FAQs)
- Shop/category/search with filters, sort, pagination; predictive search API
- Product pages: gallery, variants, qty, stock badges, reviews, JSON-LD, related products
- Cart drawer + cart page, persistent guest carts (cookie-keyed), wishlist (guest + account)
- **Guest checkout with Cash on Delivery** — server re-prices everything, validates stock, applies coupons, computes city-based shipping with free-shipping threshold, decrements stock transactionally, writes `InventoryLog` + status history, supports optional account creation
- Order confirmation + public order tracking (order # + phone)
- Customer accounts: register/login (JWT cookie), addresses, order history, wishlist
- Pakistan specifics: PK phone validation/formatting (`03XX-XXXXXXX`), 10 seeded cities with courier + ETA + delivery fee, PKR formatting
- Support: contact form, RMA/returns, corporate/bulk quote form, FAQ, policies, blog
- SEO: per-page metadata, sitemap.xml, robots.txt, Product JSON-LD

## Admin console (`/admin`)

JWT-protected (role-aware session), audit-logged mutations:

- **Dashboard** — KPIs, 14-day sales chart, recent orders, low-stock alerts
- **Products** — CRUD with variants, ordered image gallery, spec table, SEO fields, flags (featured/best-seller/new/sale), bulk publish/unpublish/feature/delete, duplicate
- **Categories** — nested categories, nav visibility, SEO
- **Orders** — search/filter, detail view with items/totals/customer, status workflow (pending→delivered/cancelled/returned) with automatic restock on cancel/return, courier/AWB/tracking fields, internal notes, full status history
- **Customers, Inventory** (logged stock adjustments), **Coupons**, **Reviews moderation**
- **Content & CMS** — pages, blog posts, FAQs, header/footer menus, homepage section toggles
- **Banners & Hero** — slides + placement banners
- **Corporate & RMA** — quote/return ticket management
- **Settings** — store identity, WhatsApp, shipping threshold/fee, COD toggle, delivery cities & courier rates

## Security implemented

- httpOnly + SameSite=Lax + Secure(prod) session cookies; JWT (`jose`, HS256, 7d/12h expiry)
- bcrypt password hashing; admin/customer sessions separated
- All admin mutations behind `requireAdmin()`; every admin action writes an `AuditLog` row
- Server-side authoritative pricing/stock at checkout — client totals never trusted
- Zod validation on all inputs; parameterized Prisma queries (no SQL injection)
- Rate limiting (in-memory fixed window) on login/register/admin-login
- Admin/customer/coupon/order data never exposed to unauthenticated clients; cost price stays server-side
- robots.txt disallows `/admin`, `/api`, cart/checkout/account

### Known security limitations

- In-memory rate limiter resets on restart and doesn't share state across instances — use Upstash/Redis for multi-instance production
- No CSRF tokens (Next.js Server Actions include origin checks; SameSite=Lax cookies mitigate)
- No 2FA for admin; consider IP allowlisting or a WAF in production
- `AUTH_SECRET` fallback exists for dev only — **set it in production**

## Not implemented / blocked

- **Online payments (Raast/JazzCash/EasyPaisa/PayFast): BLOCKED** — no merchant credentials supplied. COD is the only live payment method; the UI does not fake gateways.
- **Image file upload:** admin accepts image URLs only (no binary upload/storage yet)
- **Courier API integrations:** courier names/fees/ETA are manual config; no live TCS/Leopards API
- **Analytics/marketing pixels:** not integrated
- **Email/SMS notifications:** not integrated (order confirmations are on-page only)
- **Multi-currency/multi-language:** PKR/English only

## Testing performed

- `npx tsc --noEmit` — clean
- `npm run build` — all 44 routes compile
- Production server smoke test: `/`, `/shop`, `/product/*`, `/category/*`, `/search`, `/cart`, `/checkout` (redirects when empty), `/wishlist`, `/track-order`, `/faq`, `/admin` (redirects to login), `/admin/login`, `/api/cart`, `/api/search`, `/sitemap.xml`, `/robots.txt` — all verified 200/307 as expected
- Seed integrity verified (32 products, 6 categories, 10 cities, admin login hash)

Not yet done: automated browser E2E suite, load testing, penetration test.

## Deployment (single VPS)

```bash
npm ci
cp .env.example .env   # fill secrets
echo 'DATABASE_URL="file:/var/www/xshop/data/prod.db"' >> .env
npm run db:deploy && npm run db:seed   # seed once
npm run build && npm run start         # or pm2 / systemd
```

SQLite backup: copy the `.db` file (use `sqlite3 .backup` for hot backups). Store `dev.db`/`prod.db` outside the web root or back up nightly.

**Do not deploy or change DNS without explicit authorization.**
