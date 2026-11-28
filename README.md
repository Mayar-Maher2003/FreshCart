# FreshCart

A multi-category online shop built with Next.js on the Route e-commerce API. Guests can browse, fill a cart and save a wishlist without an account; login is only needed at checkout.

**Live:** [freshcart-forest.vercel.app](https://freshcart-forest.vercel.app/)

![FreshCart home hero](docs/screenshot-hero.png)

## Features

- **Shopping:** home page with a full-screen hero slider, categories, new arrivals, brands and product sections.
- **Catalog:** `/products` with filter chips, sorting, price range, URL-based state, pagination and search (by title, description, brand and category). Category and brand pages.
- **Product pages:** image gallery with thumbnails and swipe, reviews, related products, Quick View from any card, and a sticky buy bar on mobile.
- **Cart and wishlist:** work for guests (saved in the browser) and for signed-in users (saved on the server). Guest data moves into the account at login.
- **Accounts:** sign up, log in, forgot password, account menu, and your orders with expandable details.
- **Checkout:** one page with address and payment, cash on delivery or card (Stripe Checkout through the API), and a success page.
- **Responsive:** designed from phone to large desktop, with keyboard and screen-reader support.

## Tech stack

- **Framework:** Next.js 16.4 (App Router, Turbopack, Cache Components, partial prerendering)
- **UI:** React 19, TypeScript, Tailwind CSS v4 (configured in CSS), `lucide-react` icons
- **Typography:** Fraunces (headings) and DM Sans (body) via `next/font`
- **Motion:** GSAP with ScrollTrigger and `@gsap/react`, Lenis smooth scrolling, React `ViewTransition` for page and image transitions
- **Data:** the Route e-commerce API (catalog, cart, wishlist, orders, addresses, auth)
- **No UI, form or state libraries:** components and forms are hand-built.

## Key technical decisions

### Authentication

- The sign-in token lives only in an **httpOnly cookie** (`SameSite=Lax`, `Secure` in production, expiry taken from the token). It never touches `localStorage` or client JavaScript.
- Every authenticated call runs in a **Server Action**, which reads the cookie on the server.
- The session is verified against the API once per request. Only an API 401 logs the user out; network errors don't.
- Protected pages (`/checkout`, `/orders`, `/account`) are guarded in `src/proxy.ts` and verified again on the server. Login redirects return to the original page, and only internal paths are accepted.

### Guest cart and wishlist sync

- The cart and wishlist have **one store** (`src/lib/store.ts`) with two modes behind the same functions:
  - **Guest:** `localStorage`, synced across tabs. The server renders an empty state, so there's no hydration mismatch.
  - **Signed in:** an in-memory copy updated optimistically. Requests are queued and only the newest response is applied. A failure reloads from the server and shows a message.
- **Merging at login:** guest items are added to the account. Cart quantities take the larger of the two values, capped at stock. Each item is retried once. Items that fail stay in local storage for the next visit. Out-of-stock or removed products are reported, never dropped silently.
- Quantities are always capped at the available stock.

### Prices and checkout

- The price shown is always the price charged. The API charges the full price, so discounts are switched off with one flag (`SHOW_DISCOUNTS` in `src/lib/config.ts`). The discount code logic stays in place for a backend that supports it.
- Delivery is free. The server checks the cart again before placing an order: if the total changed since the customer saw it, checkout reloads with the new total and keeps the form.
- Card orders return to the success page, which polls briefly for the new order.

### Design system ("Dark forest")

- All colors, spacing and type are **CSS variables in `src/app/globals.css`**, mapped into Tailwind's theme. Tailwind's default palette is disabled, so off-system colors can't be used by accident.
- Semantic tokens (`background`, `surface`, `text`, `primary`, `glass`, `danger`) cover the dark theme. Product photos and logos sit on a light "warm glass" surface, and light islands use `.theme-light`.
- One reusable surface (`warm-glass`) and one image tone (`product-tone`) keep product images consistent across cards, cart, checkout and search.

### Motion

- Motion is layered and optional. Smooth scrolling, reveals, image morphs and the hero slider all check for **reduced motion**, which turns them off or reduces them to fades.
- Animations start in effects, not during render, so server rendering stays stable with Cache Components.
- Infinite animations stop under reduced motion, and marquees become static.

### Accessibility

- All text and background pairs meet WCAG AA contrast (listed at the top of `globals.css`).
- Every interactive element has a visible focus ring. Tap targets are at least 40–44px.
- Horizontal scrollers stay keyboard- and swipe-friendly, with labelled arrow controls and no visible scrollbars.
- Decorative copies in marquees are `aria-hidden` and `inert`.

## Getting started

### Requirements

- Node.js 20.9 or newer (required by Next.js 16)
- npm (a `package-lock.json` is included)

### Install and run

```bash
git clone <this repository>
cd my-next-app
npm install
```

Create `.env.local` in the project root:

```bash
# Required: base URL of the Route e-commerce API

NEXT_PUBLIC_API_URL=https://ecommerce.routemisr.com/api/v1

# Optional: public origin of this site, used as the return address for card payments.

# Defaults to the origin of the request when unset.

NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |

### Notes

- Card payments are created by the Route API's checkout session and need a valid `NEXT_PUBLIC_SITE_URL` for the return address when you test them locally.
- Keep `.env.local` out of version control. It is already listed in `.gitignore`. Never commit API tokens or passwords.
- Product images are served from the Route API's domain (allowed in `next.config.ts`). Image credits are in [CREDITS.md](CREDITS.md).

## Project structure

```text
src/app/            routes (App Router), global styles and tokens
src/components/     UI kit, product, cart, checkout, layout and motion components
src/lib/            API client, cart/wishlist store, session, server actions, validation
src/proxy.ts        route protection
public/             logos, category and hero images
```
