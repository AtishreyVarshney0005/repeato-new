# Repeato Node.js API

Express REST API for the Repeato frontend. Requires Node.js 18+ and MySQL 8.0+.

## Setup

1. Create a MySQL user/database, or run `database/schema.sql` in MySQL Workbench / the MySQL CLI. The schema creates and selects the `repeato` database.
2. Copy `.env.example` to `.env`, then set the MySQL credentials and a random `JWT_SECRET` of at least 32 characters. If your MySQL server requires TLS, set `DB_SSL_CA` to its trusted CA certificate path; do not enable unverified public-key retrieval.
3. From this directory run `npm install`, then `npm run dev`.
4. The API listens on `http://localhost:4000`; `GET /api/health` checks the database connection.

## Routes

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/signup` | Public; creates customer or restaurant account |
| POST | `/api/auth/login` | Public; email/password |
| GET | `/api/me` | Authenticated |
| GET | `/api/restaurants?q=` | Public; active restaurants |
| GET | `/api/restaurants/:restaurantId/menu` | Public; active restaurant menu |
| POST | `/api/restaurants` | Restaurant account |
| PATCH | `/api/restaurants/:restaurantId` | Owning restaurant or admin |
| PUT | `/api/restaurants/:restaurantId/menu/:itemId` | Owning restaurant or admin; use `new` as the item ID to create |
| DELETE | `/api/restaurants/:restaurantId/menu/:itemId` | Owning restaurant or admin |
| GET | `/api/orders` | Authenticated; scoped to the current customer/restaurant |
| POST | `/api/orders` | Customer; server validates items and computes prices |
| PATCH | `/api/orders/:orderId/status` | Customer can cancel their own order; owning restaurant/admin can advance order status |
| GET | `/api/notifications` | Authenticated; current user only |
| PATCH | `/api/notifications/read` | Authenticated; current user only |

Send `Authorization: Bearer <token>` on protected routes. Signup/login return a `user` and a short-lived JWT `token`. Restaurant accounts must create a restaurant profile before managing its menu; new restaurants start as `pending`.

Order creation takes item IDs and quantities, not client prices or bill totals. The API reads current menu prices/settings, checks coupon/wallet/loyalty balances and stores the order in one SQL transaction. Online gateway payments are **not** integrated: non-cash orders remain `pending` until a payment provider and verified webhook are added. Never mark them paid based only on a browser request.

Public signup cannot create admins. Create the first admin through a controlled operator action (for example, promote a verified account's `users.role` to `admin` in MySQL); do not expose admin role assignment through the public API.

## Current scope

This is the server foundation for auth, restaurant/menu management, order creation/status, notifications, role/ownership checks and audit events. OTP, social login, passkeys, payment processing, campaign management, admin reporting, CSV exports and frontend migration from the local demo store are not implemented yet.
