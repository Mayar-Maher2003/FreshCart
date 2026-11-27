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
  - `new Date()` / `Date.now()` during render breaks prerender: in a Client Component it aborts the Suspense boundary (client render, React error #419). Keep time/random/browser-only work in effects. The hero's GSAP slider starts in an effect for this reason (the first slide is server-rendered).
  - Route protection lives in `src/proxy.ts` (Next 16 renamed middleware to proxy).
  - `error.tsx` gets a `retry` prop.
- **React 19.3**, **TypeScript**, **Tailwind v4** (configured in CSS, no tailwind.config). Path alias `@/*` → `src/*`.
- Icons: `lucide-react` only.
- Motion: `lenis` (smooth scroll), `gsap` + ScrollTrigger + `@gsap/react` (reveals, hero slider + parallax), React `<ViewTransition>` (page crossfade, image morph). No config flag needed in 16.4.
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
src/components/ui/         Button (+buttonStyles), Input, Badge, Card, Container, Skeleton, Dialog, Spinner, BrandLoader
src/components/            ProductCard, ProductGrid, Price, Stars, SectionHeader, CategoryRow (+CategoryMarquee), BrandLogo, Toaster
src/components/product/    Gallery, QuickView, PurchasePanel, ReviewList, Breadcrumb, Description
src/components/products/   FilterBar, FilterChip, ActiveFilters, Pagination (/products)
src/components/cart/       AddToCartButton, WishlistButton, QuantityStepper, CartView, WishlistView
src/components/auth/       LoginForm, SignupForm, ForgotPasswordForm, FormParts, RedirectIfLoggedIn
src/components/checkout/   CheckoutForm (address, payment, summary), CartRefresh
src/components/orders/     OrderCard
src/components/layout/     Header, AccountMenu, MobileMenu, NavLinks, SearchForm, CountBadges, SessionBridge/Sync
src/components/motion/     SmoothScroll (Lenis, anchors, scroll-to-top), Reveal (the only scroll animation), PageTransition, IntroLoader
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
src/lib/motion.ts           GSAP setup, Lenis instance, MOTION settings, arrival flag, markMorph (shared image name), useReducedMotion
src/lib/fly.ts             flyToCart (dots from the button's cart icon → [data-cart-target]), useCartFlying (badge waits for the last dot)
src/lib/search.ts          shared keyword matching (getProducts + header instant search), SearchItem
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
- No hardcoded colors. Two exceptions: `src/app/icon.svg` (SVG favicons can't read CSS variables) and the brand colors inside `public/logos/*.svg` (brand data, not design colors).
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
  - Fly to cart: only `AddToCartButton` sends dots (not Buy Now, not the heart). Dots 1 to n-1 kick the header icon, the last one bounces it and updates the counter, and the "Added" pop-up shows once that bounce settles. All timings derive from the constants in `fly.ts`.
  - Pop-ups: compact pills, `showToast(title, {kind, srText, image, action, duration})`, stacked (max 3, newest on top, the same message replaces itself). Durations 2.5s (errors 4s). Desktop: in from the right edge; mobile: down from the top. The stack is a manual popover, and while a modal is open it's portalled into that dialog so it stays clickable.
  - Marquees: the top bar is pure CSS; categories use `gsap.ticker` with copies marked `aria-hidden` + `inert`. Both are static with reduced motion.
  - Intro: the head script sets `html.intro` once per session (`sessionStorage freshcart:intro`); a CSS cap hides it after 1.2s.
  - Product cards: `TiltCard` (lift, scale, cursor tilt; CSS in `.tilt-card`, desktop + motion only) and `HoverImage` (`images[0]`, loaded on first hover). Grids are 2/3/4 columns; home and "You may also like" show 8, /products 12 per page.
  - /categories: full-image cards. Most API category images have a label baked into the bottom, so the image box is 118% tall (the label falls outside the card). The gradient is AA-checked up to about 40% of the card height.
  - Home hero (`components/hero/Hero.tsx`): full-screen (`h-svh`) GSAP slider (6s per slide, 1.2s crossfade, Ken Burns, "01 / 04" counter with a progress line, arrows and swipe). It pauses when the tab is hidden or the hero is off screen.
  - Transparent header on home only: `html.hero-header` (set by the head script on "/" and by the hero while mounted) makes the header fixed and transparent. `html.header-scrolled` (past 80px, `HeaderScroll`) fades in a fully solid white `::before` (95% still showed text underneath). Header items opt in with the `over-hero:` variant; never put it on dropdown/menu contents. Hero images in `public/assets/` are 2400px-wide AVIFs under 300 KB, from Pexels (sources in `CREDITS.md`; electronics is still a portrait photo), each with a `focus` point for the crop. Text and controls: the button ends 120px above the bottom, the controls sit 32px from it, and the `short:` variant (height < 700px) tightens spacing.
  - Replacing an image under the same name: clear BOTH `.next/dev/cache/images` (used by `next dev`) and `.next/cache/images` (used by `next build`/`start`). Optimized images are cached by URL, width and quality, not by file content, so stale copies keep being served otherwise. Then re-check the `focus` points.
  - Home: the hero, then light sections on ivory (categories, new arrivals, electronics, women's fashion, brands), then the footer: one row, site-wide (ivory `background` with a `sage` top border, primary 12px uppercase text; © year, Shop · Categories · Brands · My orders, "All rights reserved"; stacked on mobile, dots hidden there). No personal name or link in it. Home sections use `SectionHeader align="center"`: eyebrow, the title between two `border` lines, and "View all" below. `SectionHeader` also takes `tone="dark"`. `Eyebrow` is also used on the /categories and /brands titles.
  - `BrandLogo variant="framed"` (home): the logo on a white chip inside a charcoal frame (6% fill, 10% border), because API logos are opaque with light backgrounds. Brands listed in `lib/brandLogos.ts` (35: Simple Icons CC0 + Wikimedia Commons public-domain SVGs, sources in `CREDITS.md`) show `public/logos/<key>.svg` in their real colors, always (no hover color change), on home and /brands. Each SVG is svgo-optimized with its viewBox cropped to the painted pixels, so `aspect` is the artwork; `opticalSize()` keeps square marks and wordmarks at similar visual weight, nudged per logo by `weight`. Other brands fall back to the API PNG. To add one: crop the viewBox tight, save it as `public/logos/<normalized name>.svg`, add `{aspect, weight?}`, and compare it side by side with the others. `Logo` also takes `tone="dark"` (ivory), currently unused.
  - ProductCard ("framed editorial"): white card with `p-2`, image as an inset `sage-light` frame with the category pill top-left. Below it: Fraunces title, a "★ 4.2 · 59 reviews" line, price (bold primary), and the `AddToCartButton appearance="pill"`. The card is an `@container`, so the pill is icon-only under 14rem (tablet and phones). On a mouse, "Quick view" is a glass pill over a primary gradient (`QuickView trigger="pill"`); touch keeps the eye under the heart. The wishlist passes `actions`, shown under the price row.
  - Smooth state changes are defined once in `globals.css`. A zero-specificity base rule gives every interactive element (`a`, `button`, inputs, `[role=button|option|menuitem]`, `[tabindex]`) the `--transition-ui` list (colors, background, border, box-shadow so focus rings fade, opacity, transforms; never layout) at `--duration-base` with `--ease-soft`. Use the `transition-ui` utility for anything else that changes on hover, not `transition-colors`, which drops box-shadow. Links that GSAP animates (`[data-hero-item]`, reveal children) transition colors only. Reduced motion keeps color, shadow and opacity fades and drops movement. Write each property list out in full: nested `var()` lists got inlined and dropped by the CSS build.
  - Infinite CSS animations need `motion-reduce:animate-none`: the global reduced-motion rule shortens durations, which makes a looping animation flicker.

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
