# FreshCart

Multi-category e-commerce site (Next.js) on the Route e-commerce API.
Read @AGENTS.md too: this Next.js version has breaking changes, so check
`node_modules/next/dist/docs/` before using an API you're unsure of.

## Product principles (apply to everything)
- Very clear and simple, as few steps as possible.
- Calm, comfortable design; short, friendly copy.
- Guests browse, add to cart and save to wishlist without an account. Login is only required at checkout.

## Working rules
- Show the plan first and wait for approval before building.
- No new packages without asking (no form, state or UI libraries so far; all hand-built).
- Use only the existing tokens and UI components.
- Check real API responses (curl) before relying on them.
- At the end, run `npx tsc --noEmit`, `npm run lint` and `npm run build`, then give a short summary: what changed, what to test by hand, what's next.

## Stack
- **Next.js 16.4** (App Router, Turbopack) with `cacheComponents` + `partialPrefetching` on:
  - Runtime data (`cookies()`, `searchParams`, `usePathname`, `useSearchParams`) must be inside `<Suspense>`.
  - Data caching uses `"use cache"` + `cacheLife()`.
  - `new Date()` / `Date.now()` during render breaks prerender: in a Client Component it aborts the Suspense boundary (client render, React error #419). Keep time/random/browser-only work in effects. The hero creates Swiper in an effect for this reason (Swiper React reads the time during render).
  - Route protection lives in `src/proxy.ts` (Next 16 renamed middleware to proxy).
  - `error.tsx` gets a `retry` prop.
- **React 19.3**, **TypeScript**, **Tailwind v4** (configured in CSS, no tailwind.config). Path alias `@/*` → `src/*`.
- Icons: `lucide-react` only. `swiper` is used only by the home hero.
- Motion: `lenis` (smooth scroll), `gsap` + ScrollTrigger + `@gsap/react` (reveals, hero parallax), React `<ViewTransition>` (page crossfade, image morph). No config flag needed in 16.4.
- API: `NEXT_PUBLIC_API_URL=https://ecommerce.routemisr.com/api/v1` in `.env.local`.

## Folder map
```
src/app/globals.css        ALL design tokens (CSS vars → @theme), keyframes
src/app/layout.tsx         TopBar, Header, Footer, Toaster, <SessionBridge> (in Suspense)
src/app/(shop)/            home, products (+[id]), categories, brands
src/app/(auth)/            login, signup, forgot-password (centered Card layout)
src/app/cart|wishlist/     guest + account cart and wishlist
src/app/checkout/          one-page checkout (+ success/); /allorders redirects to success (next.config)
src/app/orders/            the user's orders (expandable cards)
src/proxy.ts               cookie check for /checkout, /orders, /account → /login?redirect=; strips ?offers while discounts are off
src/components/ui/         Button (+buttonStyles), Input, Badge, Card, Container, Skeleton, Dialog
src/components/            ProductCard, ProductGrid, Price, Stars, SectionHeader, CategoryRow, BrandLogo, Toaster
src/components/product/    Gallery, QuickView, PurchasePanel, ReviewList, Breadcrumb, Description
src/components/products/   FilterBar, FilterChip, ActiveFilters, Pagination (/products)
src/components/cart/       AddToCartButton, WishlistButton, QuantityStepper, CartView, WishlistView
src/components/auth/       LoginForm, SignupForm, ForgotPasswordForm, FormParts, RedirectIfLoggedIn
src/components/checkout/   CheckoutForm (address, payment, summary), CartRefresh
src/components/orders/     OrderCard
src/components/layout/     Header, AccountMenu, MobileMenu, NavLinks, SearchForm, CountBadges, SessionBridge/Sync
src/components/motion/     SmoothScroll (Lenis, anchors, scroll-to-top), Reveal (the only scroll animation), PageTransition
src/lib/api.ts             public, cached catalog API + apiRequest() (low-level)
src/lib/types.ts           API response types
src/lib/productParams.ts   /products URL filters: parseFilters, productsHref, sort/price options
src/lib/store.ts           cart + wishlist + session client store (the ONLY cart/wishlist logic)
src/lib/snapshot.ts        server-safe types/helpers (ProductSnapshot, CartItem, toSnapshot, unitPrice)
src/lib/session.ts         httpOnly cookie helpers, getSession() (verifyToken, once per request)
src/lib/auth-actions.ts    "use server": signIn/signUp/signOut, forgot/verify/reset password
src/lib/account-actions.ts "use server": server cart/wishlist + syncGuestData
src/lib/actions.ts         "use server": getProductsByIds (fresh data for cart/wishlist/QuickView)
src/lib/config.ts          SHOW_DISCOUNTS (store-wide switch, see Key decisions)
src/lib/orders.ts          server-only: loadCheckout (cart + stock fixes, addresses, phone), getMyOrders
src/lib/checkout-actions.ts "use server": placeOrder (cash order or card checkout session)
src/lib/orderFormat.ts     order display helpers (date, payment label, address)
src/lib/validation.ts      shared form rules (browser + server), normalizePhone, safeRedirect
src/lib/motion.ts           GSAP setup, Lenis instance, MOTION settings, arrival flag, markMorph (shared image name)
src/lib/toast.ts, cn.ts (cn + focusRing), format.ts (formatPrice, discountPercent)
```

## Design system: "Forest Luxury"
Tokens are defined only in `globals.css`, and Tailwind's default palette is disabled (`--color-*: initial`), so `bg-red-500` or `text-white` don't exist.

| Token | Value | Use |
|---|---|---|
| `primary` / `primary-hover` | #003D28 / #00543A | brand, top bar, primary buttons, links, active states |
| `on-primary` | #FFFFFF | text on primary |
| `sage` / `sage-hover` | #A8B9A5 / #98AB95 | secondary buttons, badges, highlights (sparingly) |
| `sage-light` | #E8EEE6 | light/hover backgrounds, image backgrounds |
| `background` | #F5F1E8 | page |
| `surface` | #FFFFFF | cards |
| `text` | #292D29 | body, headings, icons |
| `text-muted` | #5C675F | secondary text (darkened from #68736B for AA) |
| `border` | #E2E5DF | borders |
| `danger` / `on-danger` | #9B3B33 / #FFFFFF | errors and sale/discount badges ONLY |

Rules:
- No hardcoded colors. The only exception is `src/app/icon.svg`, because SVG favicons can't read CSS variables.
- No gold or other unrelated accent colors.
- Text on sage is `text` or `primary`, never white. `text-muted` on sage fails contrast; don't use it.
- All text/background pairs pass WCAG AA (checked pairs are listed at the top of `globals.css`).
- Fonts: **Fraunces** for headings (h1–h4 automatically, or `font-heading`) and **DM Sans** for body, both via `next/font`.
- Type scale: xs → 5xl with line heights. Radius: sm/md/lg/xl. Soft green-tinted shadows: sm/md/lg. Durations: 150/200/300ms.
- Every interactive element uses `focusRing` from `lib/cn.ts`. Tap targets are at least 40–44px.

## Key decisions
- **Auth tokens:**
  - The token lives only in an httpOnly cookie `freshcart_token` (sameSite=lax, secure in production, expiry from the JWT, 90 days). It's never in localStorage or client JS.
  - Every authenticated call goes through Server Actions in `auth-actions.ts` / `account-actions.ts`, which use `requireToken()`.
- **Session:**
  - `SessionBridge` (server, in Suspense) calls `getSession()`, which checks the token with `/auth/verifyToken`. It passes `{name, invalid}` to `SessionSync`, which calls `applySession()` in the store.
  - Only an API 401 logs out (quietly); network errors don't.
  - Pages under `/checkout` and `/orders` also verify on the server with `<RequireSession>`.
- **Store (`lib/store.ts`) has two modes behind the same functions** (`add`, `remove`, `updateQuantity`, `clear`, `toggleWishlist`, `removeFromWishlist`, `refreshCartData`, plus the hooks `useCart`, `useWishlist`, `useSession`, `useHydrated`):
  - `local` (guests): localStorage keys `freshcart:cart:v1` / `freshcart:wishlist:v1`, synced across tabs. The server snapshot is empty, so there's no hydration mismatch.
  - `account` (logged in): an in-memory copy, updated optimistically. Cart requests are queued and only the newest answer is applied. Failures reload from the server and show a toast.
  - Items are keyed by the API product `_id`, with a small snapshot (title, image, price, priceAfterDiscount, stock) plus quantity.
  - Quantity is always capped at stock.
- **Guest → account sync** (`syncGuestData`, runs when a logged-in session meets non-empty local data):
  - Cart: if the product isn't in the server cart, POST it (adds 1) then PUT the count. If it is, PUT `min(max(local, server), stock)`. Items are processed one at a time.
  - Wishlist: POST the ids the server doesn't have yet.
  - Each item is retried once. Failed items stay in localStorage and retry on the next load. Out-of-stock or deleted products are reported in the toast, never dropped silently. On success the local copies are cleared.
  - Logging out switches to local mode with an empty cart.
- **Redirects:** login links pass `?redirect=<path>`, and `safeRedirect()` allows only internal, non-auth paths. Logged-in visitors to /login and /signup go to `?redirect=` or home (`RedirectIfLoggedIn`, verified session).
- **Prices: the price shown is always the price charged.**
  - The API charges the full `price` everywhere (cart v1 and v2, cash and card orders). So `SHOW_DISCOUNTS = false` in `src/lib/config.ts`.
  - The flag drives `isOnSale()` (Price.tsx) and `unitPrice()` (snapshot.ts), the Offers nav link, the "On sale" chip, `?offers` parsing and redirects (proxy + next.config), and the hero's offer slide. The discount code stays; turn the flag on only with a backend that honours `priceAfterDiscount`.
- **Delivery is free:** cash orders use v1 `POST /orders/:cartId` (tax 0, shipping 0). v2 adds tax 20 + shipping 100: don't use it. Card sessions also charge 0. `cartTotals()` has no shipping rule.
- **Checkout:**
  - One page. On load the server caps quantities to stock and removes sold-out lines (notes shown), and the client compares prices with what the cart showed.
  - `placeOrder` re-reads the cart and refuses if `totalCartPrice` differs from the total the customer saw (`cartChanged` → refresh, form kept).
  - Card: `POST /orders/checkout-session/:cartId?url=<origin>`. The API always returns to `<origin>/allorders` (→ `/checkout/success?method=card`) and cancels to `<origin>/cart`. The order appears after payment, so the success page looks for a recent card order with a short retry.
  - `GET /orders/user/:id` is public in the API: only call it with the verified session id (`requireUser`). `GET /users/:id` includes the password hash: pick `phone` only.
- **Errors:** single-item getters (`getProduct`, `getCategory`, `getBrand`) return `null` for missing or invalid ids, because error classes don't survive a `"use cache"` boundary.
- **Motion:**
  - `html.motion` (inline head script) is set only with JS on and no reduced motion; CSS hides `[data-reveal]` only under it, plus a 2.5s CSS failsafe. Reduced motion: no Lenis, no reveals, no morphs.
  - Use `<Reveal>` (`stagger`, `immediate`) for any new entrance animation. It plays once; state is on the DOM node because Cache Components keeps old routes mounted (hidden by Activity).
  - Wrap every new `page.tsx` in `<PageTransition>`. /products results use `ProductGrid reveal={false}`.
  - After a client navigation, on-screen reveals show at once (the crossfade is the arrival animation).
  - Inner scroll areas need `data-lenis-prevent` (vertical) or `data-lenis-prevent-horizontal` (sideways rows). Dialogs pause Lenis.
  - Product image morph: `MorphLink` names the clicked `[data-morph]` image `product-hero`; the product page gallery strip has the same name.

## API quirks (verified with curl)
- **Page size is capped at 50.** Use `fetchAll()` for full lists (brands 54, subcategories 60, products 56).
- **`keyword` filter returns nothing.** Search loads all products and filters by title, description, brand, category and subcategory in `getProducts`.
- **Offers:** use `priceAfterDiscount[gt]=0`. Category filter: `category[in]`.
- **Malformed ObjectIds return a 500.** Validate with `isValidId()` first.
- **Errors come in two shapes:** `{message}` or `{message:"fail", errors:{msg, param}}`.
- **Signup rules:** name at least 3 characters, password at least 6 characters, Egyptian phone (`01X…` 11 digits or `+20…`). A taken email returns "Account Already Exists".
- **Auth header:** `token`.
- **Cart:**
  - `POST /cart` adds 1 each call.
  - `PUT /cart/:id {count}` doesn't check stock; we cap it.
  - `GET /cart` returns 404 "No cart exist" before the first add.
- **Discounts are never charged:** cart line `price` is the full price (v1 and v2). The cart's "after discount" total is for coupons only. See `SHOW_DISCOUNTS`.
- **Orders:** `POST /orders/:cartId` (v1 cash) and the checkout session both empty the cart. `/v2/orders/checkout-session` doesn't exist. Orders have a short public number `id` (e.g. 11443) besides `_id`.
- **Addresses:** `GET/POST /addresses {name?, details, phone, city}`, `DELETE /addresses/:id`.
- **Test account:** credentials are in `.env.local` as `TEST_EMAIL` / `TEST_PASSWORD` (throwaway; the API can't delete it). Leave its cart, wishlist and addresses empty after tests. It has 2 test cash orders (#11443 v1, #11444 v2); don't place more without asking.

## Status
Done:
- Foundation: tokens, UI kit, layout, API layer.
- Home: hero, categories, product sections, brands.
- `/products`: filter chips, URL state, pagination, search, offers.
- Product details: gallery, reviews, related products, sticky mobile bar.
- Quick View and the categories/brands pages.
- Guest cart and wishlist, then real auth (login, signup, forgot password), sync, and the account menu with logout.
- Motion: Lenis, reveals, page crossfade, image morph, micro-interactions.
- Full-price decision (`SHOW_DISCOUNTS`), free delivery, one-page checkout (cash + card), success page, `/orders`, logged-in redirect from /login and /signup.

Not covered by tests yet: forgot-password with a real inbox (its success response is unconfirmed); a completed Stripe payment end to end (the return to /allorders and the card order appearing); a cash order placed through the UI (the API call itself is verified).
