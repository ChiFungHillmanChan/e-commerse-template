# E-Commerce Template Overhaul — Design Spec

**Date:** 2026-03-13
**Approach:** Systematic overhaul by domain (Approach B)
**Goal:** Make the template fully production-ready and plug-and-play. Clone, set env vars, deploy. Customize UI/UX and add features as needed — no broken flows, no missing infrastructure.

---

## Domain 1: Authentication System

### Current State
- Admin layout checks `user_roles` table, redirects if not authenticated
- No login, signup, or password reset pages exist
- Middleware exists but only handles i18n routing — no auth protection
- No way to actually become authenticated

### Changes

**New Pages (all bilingual EN/ZH):**
- `/[locale]/auth/login` — email + password form with Supabase Auth
- `/[locale]/auth/signup` — email + password + name + phone
- `/[locale]/auth/forgot-password` — email-based password reset
- `/[locale]/auth/callback` — handles Supabase auth redirect (magic link, password reset)

**Auth Infrastructure:**
- `AuthProvider` context component wrapping the app — provides session state to client components
- Extend existing i18n middleware to also handle auth — protect `/admin/*` and `/account/*` routes (redirect to login if no session)
- First signup automatically gets admin role (developer convenience for setup)
- Subsequent signups are customers by default

**Account Pages:**
- `/[locale]/account` — account overview (name, email, quick links)
- `/[locale]/account/orders` — order history (already partially exists, needs auth gate)
- `/[locale]/account/profile` — edit name, phone, address
- `/[locale]/account/wishlist` — (defined in Domain 6)

**Header Changes:**
- Show "Login" link when unauthenticated
- Show user avatar/name + "Logout" when authenticated
- Admin link visible only for admin users

**Not Included:** OAuth/social login, magic link (easy to add per project).

---

## Domain 2: Checkout & Order Flow

### Current State (Broken)
- Checkout form field names don't match `/api/orders` expectations:
  - Form sends `customer: { email, phone, firstName, lastName }` → API expects `customerInfo`
  - Form sends `shippingAddress: { address, city, district }` → API expects `shippingAddress: { line1, city, country, postalCode }`
  - Form sends cart items without `unitPrice` or `productSnapshot` → API expects both (critical data gap)
  - Form sends `variant` in items → API doesn't expect it
- Existing `checkoutSchema` in `validators.ts` validates flat fields but API expects nested structure — schema is unused anyway
- No backend stock validation — can order out-of-stock items
- `products.stock` never decremented after order
- No client-side validation error display
- API trusts client-submitted prices (security issue)

### Changes

**Fix Field Mapping (form adapts to API's nested structure):**
- Replace `checkoutSchema` with new `orderSchema` in `src/lib/validators.ts` — nested structure matching what `/api/orders` expects: `{ customerInfo: {...}, shippingAddress: {...}, items: [{productId, quantity, variantId?}] }`
- `variantId` is optional — product variants are stored as a JSON array on `products.variants`. The `variantId` is a string key into that array (e.g. `"red-xl"`), not a FK to a separate table.
- Form submits nested structure; API validates with same schema
- **Price is NOT submitted by client** — API looks up authoritative `unitPrice` from `products` table and captures `productSnapshot` server-side. This fixes the security issue of trusting client prices.

**Client-Side Validation:**
- Wire `react-hook-form` with Zod resolver on checkout form
- Display field-level error messages below each input
- Disable submit while form is invalid

**Backend Stock Validation:**
- `/api/orders` checks all cart items have sufficient `products.stock` before creating order
- Returns `400` with specific error: which item(s) are out of stock and available quantity
- Atomic check via PostgreSQL function called through `supabase.rpc('create_order_with_stock_check', ...)` — Supabase JS client has no native transaction API, so stock validation + order creation happens in a single Postgres function

**Stock Decrement:**
- Supabase database function/trigger: when `order_items` row inserted, decrement `products.stock` by `quantity`
- If stock goes below 0, trigger fails and rolls back the order (safety net)

**Order Confirmation Improvements:**
- Show order number, items summary, estimated timeline on confirmation page
- Link to order detail page

---

## Domain 3: Loading, Error & Not-Found States

### Current State
- Zero `loading.tsx`, `error.tsx`, or `not-found.tsx` files in entire project
- Slow loads show blank page; errors show raw Next.js error page

### Changes

**Skeleton Primitives (`src/components/ui/`):**
- `SkeletonCard` — product card placeholder
- `SkeletonTable` — admin table placeholder
- `SkeletonForm` — form with input placeholders
- Composable, match actual page layouts

**`loading.tsx` Files:**
- Storefront: home, products list, product detail, cart, checkout, search, account/orders, wishlist
- Admin: dashboard, products, orders, customers, payments, settings, reviews

**`error.tsx` Files:**
- `(storefront)/error.tsx` — branded error with retry + go home
- `admin/error.tsx` — admin-styled error with retry + go to dashboard
- `checkout/error.tsx` — checkout-specific error (preserves cart)

**`not-found.tsx` Files:**
- `app/[locale]/not-found.tsx` — branded 404 with search bar + home link
- Product not-found — "Product not found" with suggested products

**All bilingual.**

---

## Domain 4: Dark Mode & Theme System

### Current State
- Dark theme CSS variables fully defined in `globals.css`
- `next-themes` package installed but only used by Sonner toast component (`useTheme` import) — no `ThemeProvider` wrapping the app, so `useTheme()` returns defaults
- No toggle component

### Changes
- Add `ThemeProvider` in root layout (`attribute="class"`, `defaultTheme="system"`)
- Add `ThemeToggle` component — sun/moon icon button, cycles light → dark → system
- Place toggle in header next to locale switcher
- Audit all pages for hardcoded colors that don't respect CSS variables — fix any found
- Admin panel shares same theme (single provider)
- Preference persists via `next-themes` localStorage

---

## Domain 5: Email Notifications

### Current State
- No email service, no templates, no notification on any event

### Changes

**Integration:** Resend (simple API, generous free tier)

**Email Templates (React Email, JSX-based):**
- `order-confirmation.tsx` — items, total, order number, shipping address
- `order-status-update.tsx` — new status, order summary, tracking info placeholder
- `payment-confirmed.tsx` — payment method, amount, order link

**Infrastructure:**
- `src/lib/email/send.ts` — `sendEmail(to, template, data, locale)` helper
- Templates in `src/lib/email/templates/`
- Templates bilingual — use order's locale to select language
- Env vars: `RESEND_API_KEY`, `EMAIL_FROM`

**Graceful Fallback:**
- If `RESEND_API_KEY` not set, log warning ("Email not configured, skipping notification") but don't block order flow
- Template works fully without email — it's an enhancement, not a dependency

**Not Included:** Marketing emails, abandoned cart (project-specific).

---

## Domain 6: Wishlist & Reviews

### Wishlist

**Database:**
- `wishlists` table: `id`, `user_id` (FK → auth.users.id), `product_id` (FK → products.id), `created_at`
- Unique constraint on `(user_id, product_id)`
- RLS: users can only read/insert/delete their own rows

**UI:**
- Heart icon on product cards and product detail page
- Toggle: filled heart = wishlisted, outline = not
- If not authenticated, clicking heart prompts login
- `/[locale]/account/wishlist` page — grid of wishlisted products with "Add to Cart" button
- Wishlist count in header (next to cart icon)

### Reviews

**Database:**
- `reviews` table: `id`, `product_id` (FK → products.id), `user_id` (FK → auth.users.id, NOT customers.id since customers table uses email as PK), `rating` (1-5 integer), `title` (text), `content` (text), `status` (enum: pending/approved/rejected), `created_at`, `updated_at`
- RLS: anyone can read approved reviews; authenticated users can insert (if they purchased the product — join through orders by user_id); admin can update status

**Storefront UI:**
- Product detail page: average star rating + review count below product name
- Product detail page: reviews section — list of approved reviews with star display, title, content, author first name, date
- Review form: star rating picker + title + content textarea, only shown to authenticated users who have a delivered order containing this product
- **Purchase verification:** Add `user_id` column (nullable FK → auth.users.id) to `orders` table via migration. When an authenticated user places an order, `user_id` is set. Guest orders have `user_id = NULL`. Review gate joins `orders.user_id = auth.uid()` + `order_items.product_id` to verify purchase. Guest orders cannot leave reviews.
- Product cards: show average rating (stars) if reviews exist

**Admin UI:**
- `/[locale]/admin/reviews` — table of all reviews with status filter (pending/approved/rejected)
- Columns: product name, customer, rating, title, status, date
- Actions: approve, reject (single + bulk)
- Link to associated product

---

## Domain 7: Security & Infrastructure

### Rate Limiting
- In-memory rate limiter using `Map` with sliding window counter per IP
- `src/lib/rate-limit.ts` — reusable `rateLimit(ip, route, limit, windowMs)` helper
- **Limitation:** In-memory store resets on deploy/restart and doesn't share state across serverless instances. This is intentional — it provides basic protection for single-instance/self-hosted deployments without adding Redis. For Vercel/serverless production, swap to Upstash Redis rate limiting (drop-in replacement, same API shape).
- Limits:
  - `/api/orders` — 10 req/min
  - `/api/payments/*` — 20 req/min
  - `/api/admin/*` — 60 req/min
  - Auth routes — 5 req/min
- Returns `429 Too Many Requests` with `Retry-After` header
- Applied via helper function called at top of each API route (not middleware — more explicit)

### CSRF Protection
- Supabase Auth uses JWT in headers → authenticated routes are inherently CSRF-safe
- For guest checkout: CSRF token generated in server component, passed as hidden field, validated in `/api/orders`
- Webhook routes exempt (use provider signature verification)

### Environment Validation
- `src/lib/env.ts` — Zod schema for all env vars
- **Required:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`
- **Optional (with warnings):** Stripe keys, Antom keys, PayMe keys, FPS keys, Resend key
- Imported in root layout — fails fast at startup with clear error message
- Lists all missing required vars in a single error (not one-by-one)

---

## Domain 8: Testing

### Setup
- **Vitest** — fast, native ESM, TypeScript out of the box
- **@testing-library/react** — component tests
- `vitest.config.ts` with path aliases matching `tsconfig.json`
- Test files co-located: `foo.test.ts` next to `foo.ts`

### Test Coverage

**Unit Tests:**
- Zod validators — all schemas with valid + invalid inputs
- Cart store (Zustand) — add, remove, update quantity, clear, calculate totals
- Price calculations — subtotal, shipping fee logic, free shipping threshold
- Env validation — missing required vars throw, optional vars warn
- Rate limiter — allows under limit, blocks over limit, resets after window

**Integration Tests (API routes):**
- `POST /api/orders` — valid order creates records; out-of-stock returns 400; missing fields returns 400; stock decremented after success
- `POST /api/admin/products` — requires auth; CRUD operations work; validates input
- Webhook routes — valid signature processes payment; invalid signature returns 401
- Auth — signup creates user + customer record; login returns session; admin check works

**Component Tests:**
- AddToCartButton — disabled at stock=0, adds item to cart store
- Checkout form — shows validation errors, submits correct field names
- Wishlist toggle — requires auth, toggles heart state
- Review form — star picker works, validates required fields
- ThemeToggle — cycles through modes

**Not Included:** E2E tests (project-specific, easy to add with Playwright).

---

## Domain 9: Admin Improvements

### Pagination
- Server-side pagination on all admin list views: products, orders, customers, payments, reviews
- 20 items per page
- URL-based: `?page=2&status=pending`
- Display total count and page info ("Showing 21-40 of 156")
- Works with existing filters (status, search)

### Dashboard Enhancements
- Low stock alert count (clickable → filtered product list)
- Pending reviews count (clickable → filtered reviews list)
- Recent customer signups (last 5)

### Reviews Management
- New page: `/[locale]/admin/reviews`
- Table with columns: product, customer, rating (stars), title, status, date
- Filter by status: all / pending / approved / rejected
- Actions: approve, reject (individual buttons)
- Bulk select + bulk approve/reject

---

## Technical Additions

**New Dependencies:**
- `resend` — email sending
- `@react-email/components` — email templates
- `vitest` — test runner
- `@testing-library/react` — component testing
- `@testing-library/jest-dom` — DOM matchers

**New Database Objects:**
- `wishlists` table + RLS policies
- `reviews` table + RLS policies
- `create_order_with_stock_check` RPC function (atomic order creation + stock validation)
- `decrement_stock` trigger function on `order_items` insert
- Separate migration files per domain for clean rollback: `wishlists`, `reviews`, `stock_functions`

**New Env Vars:**
- `RESEND_API_KEY` (optional)
- `EMAIL_FROM` (optional, defaults to `noreply@example.com`)

---

## What This Achieves

After implementation, the template workflow is:
1. Clone repo
2. Create Supabase project, run migrations
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` in `.env.local`
4. Optionally add Stripe keys (and/or other payment provider keys)
5. Optionally add Resend API key for emails
6. `pnpm install && pnpm dev`
7. Sign up — first user becomes admin automatically
8. Customize UI/UX, add products via admin, deploy

No broken flows. No silent failures. Everything gracefully degrades if optional services aren't configured.
