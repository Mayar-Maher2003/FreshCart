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
src/components/ui/         Button (+buttonStyles), Input, Badge, Card, Container, Skeleton, Dialog, Spinner, BrandLoader, ScrollRow (+ScrollArrow)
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

## Design system: "Dark forest" (on the Forest Luxury palette)
The whole site carries the hero's mood: a deep forest-black page, ivory text, sage for muted text, and light islands for products and logos.
Tokens are defined only in `globals.css`, and Tailwind's default palette is disabled (`--color-*: initial`), so `bg-red-500` or `text-white` don't exist.

Semantic tokens (`:root` = dark; `.theme-light` restores the light palette inside one element):

| Token | Dark (site) | Light island | Use |
|---|---|---|---|
| `background` | #141C18 | #F5F1E8 | page |
| `surface` | #1E2A23 | #FFFFFF | panels, menus, dialogs, cards |
| `border` | ivory 10% | #E2E5DF | soft borders |
| `text` | #F5F1E8 ivory | #292D29 | headings, body, icons |
| `text-muted` | #A8B9A5 sage | #5C675F | secondary text, eyebrows |
| `primary` / `primary-hover` | `sand` #E9E1D0 / #F2ECDF | #003D28 / #00543A | primary buttons (sand pill), links, active states, focus rings |
| `on-primary` | #003D28 | #FFFFFF | text on primary (green on the sand pill) |
| `sage` / `sage-hover` | #A8B9A5 / #98AB95 | same | badges, active filter chips (with `ink` text) |
| `sage-light` | ivory 6% | #E8EEE6 | subtle hover / selected fills |
| `glass` / `glass-hover` / `glass-border` | ivory 10% / 16% / 15% | charcoal 6% / 10% / 12% | secondary buttons, inputs, frames, chips, section-header lines |
| `danger` / `on-danger` | #E8958A / #141C18 | #9B3B33 / #FFFFFF | errors and sale/discount badges ONLY |

Fixed tokens (same everywhere): `ivory` #F5F1E8 and `ink` #141C18 (text and gradients over photos, backdrops), `sand` #E9E1D0 (the warm "white" of the dark theme; there is no pure white on dark), `forest` / `forest-hover` #003D28 / #00543A (top bar, hero and category fills), `frame` #E8EEE6 (the light color of the warm-glass surface). Body text and headings stay ivory (15.4:1); links and pills are sand, so they read as a gentle warm accent.

**Warm glass (`warm-glass` utility in `globals.css`): the ONE surface for product images and image/logo boxes.** Product cards (the whole card), Quick View's image panel, the product page gallery and thumbnails, cart / checkout / order lines, instant search results, the "Added" toast thumbnail, category circles and brand chips. It's `frame` 95% over the page as a solid color (`color-mix(frame 95%, ink)`) with `isolation: isolate`: a translucent fill can't work, because an opaque image blended into it comes out lighter than the surface around it. Images on it use `mix-blend-multiply` (white backgrounds melt in; grey studio backgrounds stay a soft grey box, which multiply can't remove). Add `.theme-light` when it holds text; muted text is #535E56 there (5.2:1). Never put an inner frame or a second surface inside it (Quick View's gallery drops its own surface for this).

**Product tone (`product-tone` utility, `--product-tone: sepia(0.08) saturate(0.94)`):** every product photo gets it (cards, Quick View, cart, checkout, orders, search, toast), never opacity. Inside `data-tone-scope` (ProductCard) it eases to true colors on mouse hover or `:focus-visible` (300ms); reduced motion keeps the tone and changes instantly (`filter` isn't in `--transition-calm`). The utility owns the image's transition (filter + transform), so don't add `transition-transform` next to it. NOT on the product page gallery or its thumbnails (always true colors, that's where people decide), logos, categories or hero photos.

Rules:
- No hardcoded colors. Three exceptions: `src/app/icon.svg` (SVG favicons can't read CSS variables), the brand colors inside `public/logos/*.svg` (brand data, not design colors), and `viewport.themeColor` in `layout.tsx` (#141c18, must equal `--background`; metadata can't read CSS variables).
- No gold or other unrelated accent colors, and no mint/green accent on dark: links and active states are sand. Brand green on the dark page fails contrast (1.6); use it only as a fill or as text on white.
- Product images (often white backgrounds, `mix-blend-multiply`) always sit on a light `frame`, never directly on the dark page. Logos sit on a light chip.
- `.theme-light` islands: ProductCard (and its skeleton), brand chips, Quick View's image panel. `.theme-light` lives in `@layer base`, so a utility on the same element (e.g. `warm-glass`) can still adjust a token. `.theme-dark` re-applies the dark tokens inside an island; every `Dialog` has it (e.g. Quick View, whose trigger lives in a card).
- Over photos use the fixed tokens (`text-ivory`, `from-ink/90`, `bg-ivory/15` glass), never `text-background`/`*-text/NN`/`*-surface/NN`, because those flip with the theme.
- Text on sage is `ink` (or `text` inside a light island), never white or ivory. `text-muted` on sage fails contrast; don't use it.
- All text/background pairs pass WCAG AA (dark and light pairs are listed at the top of `globals.css`).
- Fonts: **Fraunces** for headings (h1–h4 automatically, or `font-heading`) and **DM Sans** for body, both via `next/font`.
- Type scale: xs → 5xl with line heights. Radius: sm/md/lg/xl. Soft dark shadows: sm/md/lg, card/card-hover (values in `:root`). Durations: 150/200/300ms.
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
  - Horizontal rows: no visible scrollbar anywhere (`scrollbar-none` utility). Wrap the native scroller in `<ScrollRow>` and mark it `data-scroll-row`: round glass arrows (`ScrollArrow`, ink 60% + blur, labelled, skipped by Tab since focusing items scrolls natively) scroll ~85% of the visible width and hide at each end or when nothing overflows; edge fades are overlays in the page color (not a mask, so fixed popovers inside the row aren't faded; `fade={false}` for image strips). Used on: filter chips, home brands row, gallery strip and thumbnails, the reduced-motion category row. Snapped rows with side padding need `scroll-px-*` or they start scrolled. The category marquee uses the same `ScrollArrow`s (always shown, it loops): a click pauses it, glides one width, then it carries on after the touch pause.
  - Product image morph: `MorphLink` names the clicked `[data-morph]` image `product-hero`; the product page gallery strip has the same name.
  - Fly to cart: only `AddToCartButton` sends dots (not Buy Now, not the heart). Dots 1 to n-1 kick the header icon, the last one bounces it and updates the counter, and the "Added" pop-up shows once that bounce settles. All timings derive from the constants in `fly.ts`.
  - Pop-ups: compact pills, `showToast(title, {kind, srText, image, action, duration})`, stacked (max 3, newest on top, the same message replaces itself). Durations 2.5s (errors 4s). Desktop: in from the right edge; mobile: down from the top. The stack is a manual popover, and while a modal is open it's portalled into that dialog so it stays clickable.
  - Marquees: the top bar is pure CSS; categories use `gsap.ticker` with copies marked `aria-hidden` + `inert`. Both are static with reduced motion.
  - Intro: the head script sets `html.intro` once per session (`sessionStorage freshcart:intro`); a CSS cap hides it after 1.2s.
  - Product cards: `TiltCard` (lift, scale, cursor tilt; CSS in `.tilt-card`, desktop + motion only) and a veil (`.card-sheen`: two diagonal `ink` layers at 20%/15%, transparent by the middle, rest ON the card from the top-left and bottom-right corners; on hover or `:focus-visible` inside they slide out through their corners to reveal the product and slide back on leave, 550ms `--duration-sheen`, the second layer 60ms later each way; z-1 above image and surface, below the pills (z-10) and the text column (`z-[2]` without `relative`, so the stretched title link still covers the card); no blend mode; mouse + motion only). No hover image swap: a second image fading in blends only inside its own fading wrapper, so its white background flashed as a box. Grids are 2/3/4 columns; home and "You may also like" show 8, /products 12 per page.
  - /categories: full-image cards. Category photos are our own (Pexels, AVIF in `public/assets/categories/`), mapped by category id in `lib/categoryImages.ts` with a `focus` (object-position) used by both the 4:5 card and the home circle; keep the subject in the upper half of the card, above the gradient. An unmapped category falls back to the API image, whose label is baked into the bottom, so that box stays 118% tall (the label falls outside the card). The gradient (`ink` → `forest`) is AA-checked up to about 40% of the card height; "Shop now" is the white primary pill.
  - Home hero (`components/hero/Hero.tsx`): full-screen (`h-svh`) GSAP slider (6s per slide, 1.2s crossfade, Ken Burns, "01 / 04" counter with a progress line, arrows and swipe). It pauses when the tab is hidden or the hero is off screen.
  - Transparent header on home only: `html.hero-header` (set by the head script on "/" and by the hero while mounted) makes the header fixed and transparent. On every page the header is dark glass: `::before` with `ink` 85% + blur (never a backdrop-filter on the header itself); on home it's hidden until `html.header-scrolled` (past 80px, `HeaderScroll`) fades it in. The hero's last 96px fade into `background`, so there's no edge. Header items opt in with the `over-hero:` variant; never put it on dropdown/menu contents. Hero images in `public/assets/` are 2400px-wide AVIFs under 300 KB, from Pexels (sources in `CREDITS.md`; electronics is still a portrait photo), each with a `focus` point for the crop. Text and controls: the button ends 120px above the bottom, the controls sit 32px from it, and the `short:` variant (height < 700px) tightens spacing.
  - Replacing an image under the same name: clear BOTH `.next/dev/cache/images` (used by `next dev`) and `.next/cache/images` (used by `next build`/`start`). Optimized images are cached by URL, width and quality, not by file content, so stale copies keep being served otherwise. Then re-check the `focus` points.
  - Home: the hero, then sections on the dark page (categories, new arrivals, electronics, women's fashion, brands), then the footer: one row, site-wide (`background` with a `glass-border` top line, sage `text-muted` 12px uppercase text; © year, Shop · Categories · Brands · My orders, "All rights reserved"; stacked on mobile, dots hidden there). No personal name or link in it. Home sections use `SectionHeader align="center"`: eyebrow, the title between two `glass-border` lines (ivory 15%), and "View all" below. `SectionHeader` also takes `tone="dark"`. `Eyebrow` is also used on the /categories and /brands titles.
  - `BrandLogo variant="framed"` (home): the logo on a light chip (`.theme-light`) inside a glass frame (`glass` + `glass-border`), because API logos are opaque with light backgrounds. The /brands card variant also puts the logo on a light chip. All 54 API brands are listed in `lib/brandLogos.ts` and show a local logo in their real colors, always (no hover color change), on home and /brands: 36 SVGs (Simple Icons CC0 + Wikimedia Commons public domain) and 18 transparent PNGs processed from the API's greyscale logos (`ext: "png"`: upscaled 2x, darkness → opacity, cropped, filled with the brand's main color, or kept black at the original shading where no official color was found). Sources and each PNG's color are in `CREDITS.md`. `aspect` is always the cropped artwork; `opticalSize()` keeps square marks and wordmarks at similar visual weight, nudged per logo by `weight`. An unknown (new) brand falls back to the API PNG. To add one: crop tight, save it as `public/logos/<normalized name>.svg` (or `.png` with `ext`), add `{aspect, weight?}`, and compare it side by side with the others. `Logo` also takes `tone="dark"` (ivory), currently unused.
  - ProductCard: ONE seamless `warm-glass` surface (`.theme-light`, `p-2`, a faint ivory ring): the image sits directly on it (multiply), with the category pill top-left, then Fraunces title, a "★ 4.2 · 59 reviews" line, price (bold primary), and the `AddToCartButton appearance="pill"` (charcoal-6% glass so it shows on the surface), with no divider or color change. No hover gradient (it split the surface); only the cover image, no hover swap. The card is an `@container`, so the pill is icon-only under 14rem (tablet and phones). Top-right, the heart and the Quick View eye are a matching pair, always visible on every device: both use `iconChip` (`lib/cn.ts`: 36px white circle + soft shadow, a 44px tap area via an invisible `::before`, and on a mouse a subtle hover: `sage-light` fill + scale 1.05, no icon color change; `WishlistButton chip`). Quick View's left half is an edge-to-edge warm-glass panel with the gallery directly on it. The wishlist passes `actions`, shown under the price row.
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
- Brand logos in real colors (all 54: 36 SVGs + 18 processed PNGs) and the site-wide "Dark forest" theme (dark tokens, light islands for products and logos).
- Full-price decision (`SHOW_DISCOUNTS`), free delivery, one-page checkout (cash + card), success page, `/orders`, logged-in redirect from /login and /signup.

Not covered by tests yet: forgot-password with a real inbox (its success response is unconfirmed); a completed Stripe payment end to end (the return to /allorders and the card order appearing); a cash order placed through the UI (the API call itself is verified).
