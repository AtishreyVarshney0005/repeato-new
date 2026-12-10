# Repeato — Loyalty-driven ordering for cafes & restaurants

Responsive front-end prototype (mobile + web) with dummy data, covering the full end-to-end flow for **customers**, **restaurant owners** and **admins**.

> Internal / confidential. Do not push to public repositories or share outside EvoluteIQ without approval.

## Node.js + MySQL backend

A separate Express API and MySQL schema are available in `../backend` and `../database/schema.sql`. See [backend setup](../backend/README.md) for database configuration, startup instructions and implemented routes. The frontend still uses its local demo store; it is not connected to the API yet.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

Node 18+ required. All data lives in the browser (localStorage). Use **Profile → Reset demo data** or **Admin → Settings → Reset** to start fresh.

### Demo accounts (password `demo123`)

| Role | Email | Mobile (OTP `123456`) |
|---|---|---|
| Customer | brunda@repeato.app | 90000 00001 |
| Restaurant owner | owner@brewhouse.in | 98450 11223 |
| Admin | admin@repeato.app | — |

The login page also has one-tap demo buttons, a simulated **passkey** (Face ID / fingerprint) sign-in, and simulated **Google / Microsoft** sign-in.

## Tech stack

- React 18 + Vite 5
- React Router 6 (HashRouter, so it runs on any static host)
- Tailwind CSS 3 with brand tokens (`#FF7A00`, `#0F0F0F`, `#6B7280`, `#F5F5F5`)
- Recharts for charts, lucide-react for icons
- One context store (`StoreContext`) that stands in for the backend

## End-to-end flows

### Customer
1. **Sign up** with email or mobile, then verify by OTP. New customers get ₹100 wallet credit and the code `WELCOME50`.
2. **Sign in** with a passkey, email + password, mobile OTP, or Google / Microsoft.
3. **Select cafes** they've visited (onboarding), or **scan a table QR**. Scanning opens the dine-in menu with the table already filled in.
4. **Menu**: switch between Dine-in, Delivery and Takeaway. Online prices include the restaurant's markup. Filters: veg, category, search.
5. **Cart & checkout**: pick a table or address, add cooking notes, apply a coupon, use restaurant coins (capped at a max %), use the wallet, and see the full bill (service charge, packaging, delivery, platform fee, GST split into CGST/SGST).
6. **Payment**: UPI apps or UPI ID, card, net banking, or cash on delivery / pay at counter. If coins and wallet cover the whole bill, the customer just places the order.
7. **Success screen**: coins earned (with tier multiplier and double-coin campaigns), a scratch card, cashback, stamp-card progress, and a coupon unlocked when the stamp card is full.
8. **Orders**: live status timeline, cancel while still "placed", rate, reorder, print invoice.
9. **Rewards**: loyalty card per restaurant, coupons, wallet history, and how tiers work.

### Restaurant
- **Onboarding** in 3 steps (details → GSTIN / FSSAI → charges). The restaurant then waits for admin approval.
- **Dashboard**: revenue, orders, repeat-customer rate, coins issued vs redeemed, revenue trend, orders by channel, top items.
- **Live order board**: New → In kitchen → Ready/Out, with accept / reject / next step and "cash collected".
- **Menu**: add, edit and delete items, mark sold out, set bestsellers. Online price is shown next to each item.
- **Charges & GST**: GST rate, GSTIN, FSSAI, dine-in service charge, number of tables, online markup, packaging fee, delivery fee, free-delivery threshold, minimum order, loyalty rules. A **live bill preview** shows how the bill changes.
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
  context/StoreContext.jsx state + actions (one action ≈ one future API call)
  data/mockData.js         seeded dummy data
  lib/pricing.js           bill & rewards engine (pure functions)
  lib/format.js, csv.js    helpers
  components/ui/           design system (Button, Modal, DataTable, Toggle…)
  components/RestaurantBits.jsx  cards, loyalty card, stamps
  layouts/                 CustomerLayout (bottom tabs on mobile), DashboardLayout (sidebar/drawer)
  pages/public|auth|customer|restaurant|admin
```

## Billing rules (`lib/pricing.js`)

```
unit price      = dine-in price, or round(price × (1 + markup%)) for online
item total      = Σ qty × unit price
coupon          = validated (active, expiry, scope, owner, single use, min order, max discount)
service charge  = (item total − coupon) × service%          [dine-in only]
packaging       = flat fee                                   [online only]
delivery        = fee unless (item total − coupon) ≥ free threshold
GST             = (item total − coupon + service + packaging) × GST%  → split into CGST/SGST
platform fee    = flat                                       [online only]
total           = sum of the above
coins           = min(requested, balance, total × maxRedeem% / coinValue)
wallet          = min(balance, total − coins)
payable         = total − coins − wallet
```

Rewards: `floor((item total − coupon)/100) × coinsPer100 × tier multiplier × (2 if double-coins)`, plus a scratch-card bonus. Every order adds a stamp; a full card creates a personal coupon. Prepaid online orders get wallet cashback (% with a cap).

> The tax treatment is simplified for the prototype. Confirm GST on service charge, delivery and platform fees with finance before go-live.

## API contract (suggested backend endpoints)

| Store action | Endpoint |
|---|---|
| login / loginWithIdentity | `POST /auth/login`, `POST /auth/otp/send`, `POST /auth/otp/verify`, `POST /auth/webauthn/*`, `GET /auth/oauth/{google,microsoft}` |
| signup | `POST /auth/signup` |
| placeOrder | `POST /orders` (server recomputes the bill and rewards), `POST /payments/intent`, payment-gateway webhook |
| updateOrderStatus | `PATCH /orders/:id/status` |
| updateRestaurant | `PATCH /restaurants/:id`, `PATCH /restaurants/:id/settings` |
| upsertMenuItem / deleteMenuItem | `PUT/DELETE /restaurants/:id/menu/:itemId` |
| createCampaign / updateCampaign | `POST/PATCH /restaurants/:id/campaigns` |
| setRestaurantStatus, setUserStatus, impersonate | `PATCH /admin/restaurants/:id`, `PATCH /admin/users/:id`, `POST /admin/impersonate` (time-limited, audited) |
| audit | written server-side on every mutating call |

## Security notes for the production build

This prototype has **no backend**, so some shortcuts are deliberately insecure. They must not ship:

- **Credentials are in `mockData.js`** in plain text, and sessions live in localStorage. In production: hashed passwords (argon2 / bcrypt), HttpOnly secure cookies or short-lived tokens, rate-limited OTP, and real WebAuthn passkeys.
- **Role checks in `App.jsx` are UX only.** The API must check authorisation on every request (role + ownership, e.g. an owner can only change their own restaurant).
- **Prices, discounts, coins and rewards are calculated on the client** for the demo. The server must recompute them and ignore totals sent by the client.
- **Payments**: use a PCI-compliant gateway (Razorpay, Cashfree, etc.) with hosted card fields; never send card data to our servers. Verify webhook signatures and use idempotency keys.
- **Secrets** (gateway keys, OAuth client secrets, SMS keys) go in environment variables or a secrets manager, never in the code.
- **CSV exports** guard against formula injection (`lib/csv.js`). Restaurant exports mask customer emails.
- **Admin impersonation** should be time-limited, read-only by default and always audited.
- **Destructive actions** (suspend, delete, cancel) need confirmations, soft delete and audit entries. Test DB migrations in staging with backups first.
- Use **parameterised queries** everywhere, and validate input on the server as well as the client.
