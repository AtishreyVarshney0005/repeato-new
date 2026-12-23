# Repeato Node.js API

Express REST API for the Repeato frontend. Requires Node.js 18+ and MySQL 8.0+.

## Setup

1. Back up your database before applying schema changes. Run `database/schema.sql` in MySQL Workbench / the MySQL CLI. It creates missing tables and preserves existing rows.
2. For existing databases, apply `database/migrations/001_add_menu_item_image.sql` if menu photos are not installed, `database/migrations/002_add_order_idempotency.sql` to prevent duplicate order creation on retries, `database/migrations/003_add_wallet_refunds.sql` to enable wallet refunds, `database/migrations/004_add_customer_reviews.sql` to enable customer reviews, and `database/migrations/005_coupon_targeting.sql` to enable coupon visibility, customer targeting and usage limits.
3. Copy `.env.example` to `.env`, then set the MySQL credentials, the exact deployed web origin in `FRONTEND_ORIGIN`, and a random `JWT_SECRET` of at least 32 characters. Development mode allows both `localhost:5173` and `127.0.0.1:5173`. If your MySQL server requires TLS, set `DB_SSL_CA` to its trusted CA certificate file path; do not enable unverified public-key retrieval.
4. From this directory run `npm install`, then `npm run dev`.
5. The API listens on `http://localhost:4000`; `GET /api/health` checks the database connection.
6. To create or update the administrator, set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run `npm run admin:setup`. This explicitly promotes the configured email to admin and resets its password; the password is hashed before it is stored.

## Routes

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/signup` | Public; creates customer or restaurant account |
| POST | `/api/auth/login` | Public; email/password |
| POST | `/api/auth/change-password` | Authenticated; confirms current password |
| GET | `/api/me` | Authenticated |
| PATCH | `/api/me` | Authenticated; update name or phone |
| GET/POST | `/api/addresses` | Customer; own addresses |
| PATCH/DELETE | `/api/addresses/:addressId` | Customer; own address |
| GET | `/api/loyalty` | Customer; own balances and tiers |
| GET | `/api/coupons` | Customer; currently eligible coupons |
| GET | `/api/restaurants?q=` | Public; active restaurants |
| GET | `/api/restaurants/:restaurantId/menu` | Public; active restaurant menu |
| GET | `/api/restaurants/:restaurantId/campaigns` | Public; active restaurant campaigns |
| POST | `/api/restaurants` | Restaurant account; creates an owner profile with tax and charge settings |
| PATCH | `/api/restaurants/:restaurantId` | Owning restaurant or admin |
| PUT | `/api/restaurants/:restaurantId/menu/:itemId` | Owning restaurant or admin; use `new` as the item ID to create |
| DELETE | `/api/restaurants/:restaurantId/menu/:itemId` | Owning restaurant or admin |
| GET | `/api/restaurant/profile` | Restaurant; own profiles |
| GET | `/api/restaurant/dashboard` | Restaurant; own summary and top items |
| GET | `/api/restaurant/customers` | Restaurant; customers who ordered from owned restaurants |
| GET | `/api/campaigns` | Authenticated; scope depends on role |
| POST | `/api/restaurants/:restaurantId/campaigns` | Owning restaurant or admin |
| PATCH | `/api/campaigns/:campaignId` | Owning restaurant or admin |
| GET | `/api/orders` | Authenticated; customer/restaurant scoped. Admins can search and filter all orders with `page`, `limit` (up to 200), `q`, `restaurantId`, `status`, and `mode` |
| GET | `/api/orders/:orderId` | Authenticated; customer, owning restaurant, or admin |
| POST | `/api/orders` | Customer; server validates items and computes prices |
| PATCH | `/api/orders/:orderId/status` | Customer can cancel their own order; owning restaurant/admin can advance order status |
| POST | `/api/orders/:orderId/rating` | Customer; one rating after completion |
| POST | `/api/orders/:orderId/reviews` | Customer; one completed-order restaurant, platform, and per-item review |
| GET | `/api/admin/reviews` | Admin; paginated review history and aggregate ratings |
| GET | `/api/admin/sales` | Admin; date-filtered restaurant totals, product sales, trends, and order-status aggregates |
| GET | `/api/admin/sales/restaurants/:restaurantId` | Admin; restaurant sales, products, order history, and customer reviews |
| GET | `/api/admin/sales/export?kind=products\|orders` | Admin; date-filtered product or transaction rows for CSV export |

Review submissions require 1–5 star ratings for the platform and every ordered item, plus a restaurant rating unless that order already has a legacy restaurant rating. Feedback is optional (up to 2,000 characters per category). The API verifies order ownership and completion, then saves all newly submitted categories atomically; a repeated category submission returns a conflict.
| GET | `/api/notifications` | Authenticated; current user only |
| PATCH | `/api/notifications/read` | Authenticated; current user only |
| GET | `/api/admin/dashboard`, `/api/admin/users`, `/api/admin/users/:userId`, `/api/admin/restaurants`, `/api/admin/restaurants/:restaurantId`, `/api/admin/audit`, `/api/admin/coupons`, `/api/admin/settings` | Admin |
| PATCH | `/api/admin/users/:userId/status`, `/api/admin/restaurants/:restaurantId/status`, `/api/admin/coupons/:couponId`, `/api/admin/settings` | Admin |
| POST | `/api/admin/coupons` | Admin |

Send `Authorization: Bearer <token>` on protected routes. Signup/login return a `user` and a short-lived JWT `token`. Restaurant accounts must create a restaurant profile before managing its menu; new restaurants start as `pending`. Owners can save a compressed JPEG cover image in the restaurant settings through the profile update route.

Restaurant owners can add, edit, mark available/sold out, and delete menu items through the menu API. Customers read those saved items from the public restaurant menu route. Menu photos are stored in the `menu_items.image` column; existing databases need the additive migration in Setup before using photo uploads.

Order creation takes item IDs and quantities, not client prices or bill totals. The API reads current menu prices/settings, checks coupon/wallet/loyalty balances and stores the order in one SQL transaction. Customer orders are takeaway-only and cash is due at pickup; other modes and payment methods are rejected. Clients must include a stable `requestId` for retries; replaying the same request returns the saved order instead of creating a duplicate. Online gateway payments are **not** integrated.

On eligible completed orders the API records loyalty coins, stamps, cashback and a customer notification in the same transaction. Cash orders are marked paid when completed; other payment types require a verified payment integration before they can be completed.

When an order with wallet funds is cancelled, the API records one pending refund per order. A background worker credits the same wallet within 10 minutes, marks the refund successful in the same database transaction, and exposes the refund amount and status in order data and wallet history.

Sales analytics use database orders only. Sales and product quantities count orders with both `status = 'completed'` and `payment_status = 'paid'`; pending, failed, cancelled, and refunded orders are excluded from revenue. The dashboard reports final order value separately from item subtotals. Repeato fee revenue uses saved `platform_fee` plus the configured `commissionPct` applied to the stored item subtotal, matching the existing transactions report. Date filters accept inclusive `from` and `to` dates in `YYYY-MM-DD` format. Product and order CSV exports are protected admin endpoints.

Public signup can create customer or restaurant accounts; restaurant owners complete their restaurant profile after sign-up. Public signup cannot create admins. Use the operator-only `npm run admin:setup` command to provision an administrator; do not expose admin role assignment through the public API.

## Remaining integrations

Payment gateway/webhook processing, OTP/passkey authentication, CSV exports, and migrating the rest of the frontend from its local demo store to these APIs still require separate implementation. Do not treat pending online payments as paid. Database schema changes must be delivered as additive migrations; do not drop or recreate production tables.
