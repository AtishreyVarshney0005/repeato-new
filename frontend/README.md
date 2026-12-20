# Repeato — Loyalty-driven ordering for cafes & restaurants

Responsive web app for **customers**, **restaurant owners** and **admins**.

> Internal / confidential. Do not push to public repositories or share outside EvoluteIQ without approval.

## Node.js + MySQL backend

A separate Express API and MySQL schema are available in `../backend` and `../database/schema.sql`. Sign-in, account profiles, addresses, orders, loyalty balances, coupons, notifications, and restaurant data are loaded from the API using the authenticated account. See [backend setup](../backend/README.md) for database configuration and implemented routes.

For production, set the frontend build environment variable `VITE_API_URL` to the public base URL of the deployed backend (for example, `https://api.example.com`, without an `/api` suffix). The Render Blueprint prompts for this value. The frontend defaults to `http://localhost:4000` only during local Vite development; a production build does not target a visitor's localhost.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

Node 18+ required. There are no built-in user accounts or demo credentials. Create an account through sign-up; admins sign in at `/admin` using an account provisioned by the backend. See the [backend setup](../backend/README.md).

## Tech stack

- React 18 + Vite 5
- React Router 6 (BrowserRouter; the host must serve the app entry point for `/admin`)
- Tailwind CSS 3 with brand tokens (`#FF7A00`, `#0F0F0F`, `#6B7280`, `#F5F5F5`)
- Recharts for charts, lucide-react for icons
- One context store (`StoreContext`) for API-backed sessions and view state

## End-to-end flows

### Customer
1. **Sign up** with email and password. New customers get their welcome credit from the backend.
2. **Sign in** with email and password. Mobile OTP sign-in is not enabled.
3. **Select cafes** they've visited (onboarding).
4. **Menu**: customers see the active restaurant's saved menu from the API; takeaway prices include the restaurant's markup. Filters: veg, category, search.
5. **Cart & checkout**: add cooking notes, apply a coupon, use restaurant coins (capped at a max %) and wallet credit, and see the full bill (packaging, platform fee, GST split into CGST/SGST).
6. **Payment**: cash on pickup only. If coins and wallet cover the whole bill, the customer just places the order.
7. **Success screen**: coins earned (with tier multiplier and double-coin campaigns), a scratch card, stamp-card progress, and a coupon unlocked when the stamp card is full.
8. **Orders**: live status timeline, cancel while still "placed", rate, reorder, print invoice.
9. **Rewards**: loyalty card per restaurant, coupons, wallet history, and how tiers work.

### Restaurant
- **Onboarding** in 3 steps (details → GSTIN / FSSAI → charges). The restaurant then waits for admin approval.
- **Dashboard**: revenue, orders, repeat-customer rate, coins issued vs redeemed, revenue trend, orders by channel, top items.
- **Live order board**: New → In kitchen → Ready/Out, with accept / reject / next step and "cash collected".
- **Menu**: add, edit and delete items, mark sold out, set bestsellers. Takeaway price is shown next to each item.
- **Restaurant profile**: upload a compressed restaurant cover photo that appears in customer discovery and the restaurant menu.
- **Charges & GST**: GST rate, GSTIN, FSSAI, takeaway markup, packaging fee, minimum order and loyalty rules. A **live bill preview** shows how the bill changes.
- **Campaigns**: a 4-step wizard (details → reward → audience → review), pause / resume, and turning coupons on or off.
- **Customers**: segments (new / regular / lapsed), tier, spend, CSV export (emails masked).
- **Profile** and table QR codes.

### Admin
- **Platform overview**: GMV, platform revenue, approval queue, payment mix, top restaurants, recent activity.
- **Restaurants**: approve, suspend or reactivate; see detail (compliance, charges, menu, orders) and **view as owner**.
- **Users**: block / unblock, user detail (orders, loyalty, audit trail), **view as user**.
- **Orders**: search and filter all orders, cancel & refund.
- **Transactions**: GST collected, commission, payouts, CSV export.
- **Campaigns & coupons** across all restaurants, plus platform-wide coupons.
- **Audit logs** (searchable, exportable).
- **All app pages**: a map of every screen with one-click "view as".
- **Platform settings**: commission, platform fee, coin value, cashback, welcome credit, tiers.

## Project structure

```
src/
  App.jsx                  routes + role guard
  context/StoreContext.jsx authenticated session, API data and view state
  data/mockData.js         public catalog examples and platform defaults only
  lib/pricing.js           bill & rewards engine (pure functions)
  lib/format.js, csv.js    helpers
  components/ui/           design system (Button, Modal, DataTable, Toggle…)
  components/RestaurantBits.jsx  cards, loyalty card, stamps
  layouts/                 CustomerLayout (bottom tabs on mobile), DashboardLayout (sidebar/drawer)
  pages/public|auth|customer|restaurant|admin
```

## Billing rules (`lib/pricing.js`)

```
unit price      = round(base price × (1 + takeaway markup%))
item total      = Σ qty × unit price
coupon          = validated (active, expiry, scope, owner, single use, min order, max discount)
packaging       = flat fee
GST             = (item total − coupon + packaging) × GST%   → split into CGST/SGST
platform fee    = flat
total           = sum of the above
coins           = min(requested, balance, total × maxRedeem% / coinValue)
wallet          = min(balance, total − coins)
payable         = total − coins − wallet
```

Rewards: `floor((item total − coupon)/100) × coinsPer100 × tier multiplier × (2 if double-coins)`, plus a scratch-card bonus. Every order adds a stamp; a full card creates a personal coupon.

> The tax treatment is simplified for the prototype. Confirm GST on packaging and platform fees with finance before go-live.

## API endpoints

| Store action | Endpoint |
|---|---|
| Login / session restore | `POST /api/auth/login`, `GET /api/me` |
| Signup / account profile | `POST /api/auth/signup`, `GET/PATCH /api/me` |
| Customer account data | `GET /api/addresses`, `/api/orders`, `/api/loyalty`, `/api/coupons`, `/api/notifications` |
| Place order / status / rating | `POST /api/orders`, `PATCH /api/orders/:id/status`, `POST /api/orders/:id/rating` |
| Restaurant profile and menu | `GET /api/restaurant/profile`, `PATCH /api/restaurants/:id`, `PUT/DELETE /api/restaurants/:id/menu/:itemId` |
| Restaurant campaigns | `GET/POST /api/campaigns`, `PATCH /api/campaigns/:id` |
| Admin data | `/api/admin/*` routes (admin role required) |
| Audit | written server-side on mutating API calls |

## Security notes

Authenticated user and order data comes from the API; role and ownership checks are enforced server-side. Remaining considerations:

- **Sessions** use bearer tokens stored in localStorage. Consider secure, HttpOnly cookies and token revocation for production.
- **Role guards in `App.jsx` are UX only.** API endpoints enforce authorization and data ownership.
- **Prices, discounts, coins and rewards shown by the client** are previews; the server recomputes them when orders are placed.
- **OTP sign-in and password reset** are unavailable until a delivery and reset provider is integrated.
- **Payments**: use a PCI-compliant gateway (Razorpay, Cashfree, etc.) with hosted card fields; never send card data to our servers. Verify webhook signatures and use idempotency keys.
- **Secrets** (gateway keys, OAuth client secrets, SMS keys) go in environment variables or a secrets manager, never in the code.
- **CSV exports** guard against formula injection (`lib/csv.js`). Restaurant exports mask customer emails.
- **Admin impersonation** should be time-limited, read-only by default and always audited.
- **Destructive actions** (suspend, delete, cancel) need confirmations, soft delete and audit entries. Test DB migrations in staging with backups first.
- Use **parameterised queries** everywhere, and validate input on the server as well as the client.
