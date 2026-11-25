# Importadora Al Costo — Ecommerce

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · MongoDB/Mongoose · Zod · Sonner · Lucide.
Spanish default, English secondary (ES/EN switch, persistent cookie). USD, money stored as integer cents.

## 1. Setup

```bash
npm install
cp .env.example .env.local        # fill in values (see below)
npm run seed                      # categories, brands, settings, VIP plan (inactive), booking types, FAQs, draft blog/products
ADMIN_EMAIL=you@domain ADMIN_INITIAL_PASSWORD='StrongPass123' npm run create-admin
npm run dev                       # http://localhost:3000
```

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `seed`, `create-admin`.

### Environment (`.env.example`)
| Variable | Notes |
|---|---|
| `MONGODB_URI` | MongoDB Atlas. **Must be a replica set** (Atlas is) — orders use transactions. |
| `AUTH_SECRET` | Random 48+ byte hex. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL (sitemap, emails, OG). |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `es` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Leave empty until confirmed — WhatsApp buttons stay hidden. Can also be set in Admin → Ajustes. |
| `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD` | Only for `create-admin`; remove the password afterwards. `ADMIN_EMAIL` also receives admin notifications. |
| `SMTP_*` | Emails are skipped (logged as "not configured") until set. |
| `PAYMENT_PROVIDER`, `PAYMENT_API_KEY`, `PAYMENT_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_SANDBOX` | Card payments stay disabled until a provider adapter is implemented and configured. |
| `UPLOAD_MAX_SIZE_MB` | 8 |

## 2. Architecture

```
src/app/(store)/…      storefront pages (all routes in the brief, each its own page)
src/app/admin/…        admin portal (server-gated layout)
src/app/api/…          route handlers (auth, cart, checkout, orders, uploads, booking, admin, webhooks)
src/components/…       layout, home, products, cart, checkout, forms, admin, shared
src/models/…           Mongoose models (catalog, commerce, users, content)
src/services/…         data access + business logic (pricing, orders, reviews, booking, account)
src/lib/…              db, auth, api wrapper (CSRF/auth/errors/rate limit), cache, uploads, email, payments, i18n
src/config/…           site defaults, cache tags, admin resource definitions, CMS defaults, illustrative images
src/messages/es.json, en.json
scripts/seed.ts, scripts/create-admin.ts
```

**Caching.** Public reads use tagged `unstable_cache` (persists across deployments). Only successful DB reads are cached — fallbacks after a DB outage are never stored. Every admin mutation calls `revalidateTag(tag, { expire: 0 })`, so changes appear immediately. User-specific data (cart, account, checkout) is never cached. `cacheComponents` is intentionally not enabled.

**Pricing & orders.** `services/pricing.ts` is the single source of truth: prices, flash sales (expiry enforced server-side), wholesale tiers, welcome discounts (5% / 10% on 1st/2nd paid purchase, per email, consent required), coupons (dates, minimum, cap, usage/per-customer limits, scope, stacking), shipping rules, free-shipping threshold, VIP free shipping and tax. Client totals are never trusted. `createOrder` is idempotent, runs in a transaction, decrements stock with conditional updates, and reserves discounts (a unique index prevents double use). Payment status and fulfillment status are separate.

**Payments.** Bank transfer / static QR: the customer sees the amount + reference and uploads a receipt (stored privately in `PrivatePaymentReceipt`, staff-only, `no-store`). Admins mark an order paid only after independent bank verification, with a mandatory note. Card: adapter interface in `src/lib/payments` (hosted checkout/tokenization, signed webhooks, idempotent events, server-side status reconciliation). **No adapter is implemented yet** because the provider (PayPhone / Kushki / Datafast) is unconfirmed; card stays hidden and checkout rejects it. The webhook returns 503 until configured.

**Uploads.** `LocalImageField` → `POST /api/upload` (staff only, folder whitelist, MIME + magic-byte check, 8MB) → binary stored in MongoDB `StoredUpload` → served by `GET /api/uploads/[folder]/[filename]` with immutable caching and `nosniff`. The browser compresses images to WebP (≤ ~4MB) before upload to respect Vercel's 4.5MB body limit. Removed or replaced images are deleted only when no other document references them. Legacy `/uploads/…` URLs fall back to a placeholder.

**Security.** Server-side sessions (HttpOnly, SameSite=Lax, Secure in production; DB stores token hashes), bcrypt(12), same-origin CSRF check on all mutations, Zod validation, regex-escaped searches, MongoDB-backed rate limits (login, register, reset, checkout, forms, tracking), ownership checks, staff/admin roles, audit log, security headers, CSV formula-injection guard, no secrets sent to the client. Guest order tracking requires reference + email (or token) and never returns address or phone.

## 3. Admin portal (`/admin`)
Dashboard (revenue, payment status, low stock, customers, VIP, bookings, subscribers, best sellers, transactions, date ranges) · Orders (filters, detail, QR verification, receipts, shipment, cancel/refund, CSV) · Products (multilingual, gallery, variants, wholesale tiers, SEO, draft/published/archived, related/bundles) · Inventory (adjustments with history) · Categories/Brands · Reviews moderation · Customers · VIP (plan, activate/renew/cancel) · Bookings (status, availability, blocked dates) · Coupons · Flash sales · Hero slider · Banners · CMS pages · Blog · FAQ · Testimonials · Team · Media library · Shipping · Booking types · Payments status · Settings (logo, contact, WhatsApp, social, hours, shipping, payments/QR, welcome popup, SEO).

## 4. Deployment (Vercel)
Set the env vars, deploy, then run `seed` and `create-admin` once against the production database. Allow Vercel IPs in Atlas network access. Configure the payment webhook URL `https://<domain>/api/webhooks/payments` once a provider is chosen.

## 5. Testing performed
- `npm run lint` (0 errors), `npm run typecheck`, `npm run build` — pass.
- End-to-end API suite against a production build and a real MongoDB replica set (in-memory): **113/113 checks passed**. Covers auth, RBAC, CSRF, uploads (magic bytes, traversal), cache invalidation, search/SKU, server pricing, stock caps, welcome 5%/10%, coupons, guest checkout, idempotency, atomic stock, over-stock rejection, private tracking, receipts, admin verification, ship-after-paid, cancel→stock release, reviews and verified label, VIP gating, concurrent double-booking prevention, lead forms, image reference safety, all storefront and admin pages, 404.
- Responsive check at 320/390/768/1024/1440: no horizontal overflow, no console or hydration errors.
- **Not tested:** live or sandbox card payments (no provider/credentials), real SMTP delivery, Lighthouse scores on production hosting.

## 6. Implementation checklist
- [x] Architecture, DB models + indexes, reusable serverless connection
- [x] Design system (brand colors, Manrope/Inter, SVG icons), header/announcement/mega menu/mobile drawer, footer
- [x] Homepage sections per reference (hero slider with centered logo + 3 CTAs, benefits, welcome popup, VIP, flash sale with real countdown, best sellers, categories, 3 banners, new products, brands, wholesale, about, reviews, blog, newsletter, WhatsApp float)
- [x] All separate routes, localized metadata, sitemap, robots, JSON-LD (store, product, breadcrumb, FAQ, blog)
- [x] Search with autocomplete/keyboard/recent; filters, sorting, URL state, server pagination
- [x] Product detail (gallery/zoom, variants, wholesale tiers, WhatsApp deep link, bundles, related, recently viewed, reviews)
- [x] Cart (guest localStorage + account sync, save for later, coupons, free-shipping bar), checkout, order success, tracking
- [x] Accounts (register/login/logout/reset, profile, addresses, orders, membership, discounts, wishlist)
- [x] Bank QR payment flow; card adapter architecture + webhook (provider pending)
- [x] VIP membership (manual monthly renewal, owner approval gate)
- [x] Booking with availability and double-booking prevention
- [x] Admin portal (all modules above), MongoDB uploads, media library
- [x] Bilingual emails (SMTP pending)
- [ ] Card provider adapter — **blocked:** provider choice, merchant credentials, current API docs
- [ ] Real logo, product photos, prices, stock — **blocked:** client data (the site currently uses a temporary SVG wordmark and labeled illustrative Unsplash images)
- [ ] English product/content translations — fill the EN fields in admin
- [ ] WhatsApp Business API automated messages — not built (requires authorized API); click-to-chat is supported
- [ ] Email verification on signup — sends once SMTP is configured; not enforced yet

## 7. Pending client information
High-resolution logo · product photos, exact prices, stock · Ecuador card provider + merchant credentials · bank details and QR image · VIP price/terms/shipping scope approval (plan seeded **inactive** at a proposed $10/month) · shipping rates and free-shipping threshold (only "store pickup in Ambato" is seeded) · booking types and durations (3 consultation types seeded) · WhatsApp number · Instagram/Facebook URLs · SMTP credentials · confirm the email spelling (importadoraalcosto@yahoo.com) · confirm English as the secondary language · owner review of the legal page templates.
