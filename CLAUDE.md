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
  - `new Date()` / `Date.now()` during render breaks prerender (Swiper does this, so the hero is in Suspense).
  - Route protection lives in `src/proxy.ts` (Next 16 renamed middleware to proxy).
  - `error.tsx` gets a `retry` prop.
- **React 19.3**, **TypeScript**, **Tailwind v4** (configured in CSS, no tailwind.config). Path alias `@/*` → `src/*`.
- Icons: `lucide-react` only. `swiper` is used only by the home hero.
- API: `NEXT_PUBLIC_API_URL=https://ecommerce.routemisr.com/api/v1` in `.env.local`.

## Folder map
```
src/app/globals.css        ALL design tokens (CSS vars → @theme), keyframes
src/app/layout.tsx         TopBar, Header, Footer, Toaster, <SessionBridge> (in Suspense)
src/app/(shop)/            home, products (+[id]), categories, brands
src/app/(auth)/            login, signup, forgot-password (centered Card layout)
src/app/cart|wishlist|checkout|orders/   checkout + orders are protected placeholders
src/proxy.ts               cookie check for /checkout, /orders, /account → /login?redirect=
src/components/ui/         Button (+buttonStyles), Input, Badge, Card, Container, Skeleton, Dialog
src/components/            ProductCard, ProductGrid, Price, Stars, SectionHeader, CategoryRow, BrandLogo, Toaster
src/components/product/    Gallery, QuickView, PurchasePanel, ReviewList, Breadcrumb, Description
src/components/products/   FilterBar, FilterChip, ActiveFilters, Pagination (/products)
src/components/cart/       AddToCartButton, WishlistButton, QuantityStepper, CartView, WishlistView
src/components/auth/       LoginForm, SignupForm, ForgotPasswordForm, FormParts
src/components/layout/     Header, AccountMenu, MobileMenu, NavLinks, SearchForm, CountBadges, SessionBridge/Sync
src/lib/api.ts             public, cached catalog API + apiRequest() (low-level)
src/lib/types.ts           API response types
src/lib/productParams.ts   /products URL filters: parseFilters, productsHref, sort/price options
src/lib/store.ts           cart + wishlist + session client store (the ONLY cart/wishlist logic)
src/lib/snapshot.ts        server-safe types/helpers (ProductSnapshot, CartItem, toSnapshot, unitPrice)
src/lib/session.ts         httpOnly cookie helpers, getSession() (verifyToken, once per request)
src/lib/auth-actions.ts    "use server": signIn/signUp/signOut, forgot/verify/reset password
src/lib/account-actions.ts "use server": server cart/wishlist + syncGuestData
src/lib/actions.ts         "use server": getProductsByIds (fresh data for cart/wishlist/QuickView)
src/lib/validation.ts      shared form rules (browser + server), normalizePhone, safeRedirect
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
- **Redirects:** login links pass `?redirect=<path>`, and `safeRedirect()` allows only internal, non-auth paths.
- **Errors:** single-item getters (`getProduct`, `getCategory`, `getBrand`) return `null` for missing or invalid ids, because error classes don't survive a `"use cache"` boundary.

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
- **The cart ignores discounts:** line `price` is the full price. Logged-in carts therefore show full prices; guests see sale prices. **Decide this before building checkout.**
- **Test account:** credentials are in `.env.local` as `TEST_EMAIL` / `TEST_PASSWORD` (throwaway; the API can't delete it). Leave its cart and wishlist empty after tests.

## Status
Done:
- Foundation: tokens, UI kit, layout, API layer.
- Home: hero, categories, product sections, brands.
- `/products`: filter chips, URL state, pagination, search, offers.
- Product details: gallery, reviews, related products, sticky mobile bar.
- Quick View and the categories/brands pages.
- Guest cart and wishlist, then real auth (login, signup, forgot password), sync, and the account menu with logout.

Next:
1. **Checkout:** address form + payment through the API's order endpoints. First resolve the discount-price mismatch.
2. **Orders page** (`/orders`): list past orders.
3. Optional: redirect logged-in users away from `/login` and `/signup`.

Not covered by tests yet: forgot-password with a real inbox (its success response is unconfirmed), and the client-side store flows, which haven't been tried in a browser.
