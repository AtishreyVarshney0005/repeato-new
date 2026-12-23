import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from './db.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const id = () => crypto.randomUUID();
const json = (value) => (typeof value === 'string' ? JSON.parse(value) : value);
const jsonArray = (value) => {
  const parsed = json(value);
  return Array.isArray(parsed) ? parsed : [];
};
const fail = (status, message) => Object.assign(new Error(message), { status });
const userFields = 'id, name, email, phone, role, status, wallet, created_at';
const orderConfirmation = (order, items) => ({
  id: order.id,
  userId: order.user_id,
  restaurantId: order.restaurant_id,
  mode: order.mode,
  note: order.note,
  status: order.status,
  rating: order.rating,
  createdAt: new Date(order.created_at).getTime(),
  items: items.map((item) => ({
    orderItemId: item.id,
    itemId: item.menu_item_id,
    name: item.name,
    emoji: item.emoji,
    qty: Number(item.quantity),
    price: Number(item.unit_price),
    veg: Boolean(item.veg),
  })),
  bill: {
    itemTotal: Number(order.item_total),
    couponDiscount: Number(order.coupon_discount),
    serviceCharge: Number(order.service_charge),
    packaging: Number(order.packaging),
    delivery: Number(order.delivery_fee),
    gst: Number(order.gst),
    gstRate: Number(order.gst_rate),
    platformFee: Number(order.platform_fee),
    coinsRedeemed: Number(order.coins_redeemed),
    walletUsed: Number(order.wallet_used),
    total: Number(order.total),
    payable: Number(order.payable),
  },
  payment: { method: order.payment_method, status: order.payment_status, txnId: order.transaction_id },
  rewards: json(order.rewards),
});

app.disable('x-powered-by');
app.use(helmet());
const frontendOrigins = new Set(
  (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);
function isLocalDevelopmentOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch {
    return false;
  }
}
app.use(cors({
  origin(origin, callback) {
    if (
      !origin
      || frontendOrigins.has(origin)
      || (process.env.NODE_ENV !== 'production' && isLocalDevelopmentOrigin(origin))
    ) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(30).optional().or(z.literal('')),
  password: z.string().min(8).max(128),
  role: z.enum(['customer', 'restaurant']).default('customer'),
});
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });
const couponInputSchema = z.object({
  code: z.string().trim().min(2).max(50).regex(/^[A-Z0-9_-]+$/i),
  title: z.string().trim().min(2).max(200),
  restaurantId: z.string().uuid().nullable().optional(),
  restaurantIds: z.array(z.string().uuid()).max(200).default([]),
  userId: z.string().uuid().nullable().optional(),
  customerIds: z.array(z.string().uuid()).max(200).default([]),
  visibleToCustomers: z.boolean().default(true),
  targetAudience: z.enum(['all', 'selected', 'new', 'existing']).default('all'),
  maxTotalUses: z.number().int().positive().nullable().default(null),
  maxUsesPerCustomer: z.number().int().positive().default(1),
  startsAt: z.string().datetime().nullable().default(null),
  expiresAt: z.string().datetime().nullable().default(null),
  discountType: z.enum(['flat', 'percent']),
  value: z.number().positive(),
  minOrder: z.number().nonnegative().default(0),
  maxDiscount: z.number().nonnegative().nullable().default(null),
  applicableCategories: z.array(z.string().trim().min(1).max(80)).max(100).default([]),
  applicableProductIds: z.array(z.string().uuid()).max(1000).default([]),
  active: z.boolean().default(true),
}).superRefine((value, context) => {
  if (value.discountType === 'percent' && value.value > 100) {
    context.addIssue({ code: 'custom', path: ['value'], message: 'Percentage discount cannot exceed 100' });
  }
  if (value.startsAt && value.expiresAt && new Date(value.expiresAt) <= new Date(value.startsAt)) {
    context.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Expiry must be after the start date' });
  }
});

function validate(schema, input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw Object.assign(fail(400, 'Invalid request data'), { details: parsed.error.flatten() });
  return parsed.data;
}

async function validateCouponAssignments(input) {
  const customerIds = [...new Set([...input.customerIds, ...(input.userId ? [input.userId] : [])])];
  const targetAudience = input.userId && input.targetAudience === 'all' ? 'selected' : input.targetAudience;
  if (targetAudience === 'selected' && !customerIds.length) {
    throw fail(400, 'Select at least one customer for this coupon');
  }
  if (targetAudience !== 'selected' && customerIds.length) {
    throw fail(400, 'Customer assignments require the selected-customer audience');
  }

  const restaurantIds = [...new Set([...input.restaurantIds, ...(input.restaurantId ? [input.restaurantId] : [])])];
  if (customerIds.length) {
    const marks = customerIds.map(() => '?').join(',');
    const [customers] = await pool.execute(
      `SELECT id FROM users WHERE id IN (${marks}) AND role = 'customer' AND status = 'active'`,
      customerIds,
    );
    if (customers.length !== customerIds.length) throw fail(400, 'One or more selected customers are unavailable');
  }
  if (restaurantIds.length) {
    const marks = restaurantIds.map(() => '?').join(',');
    const [restaurants] = await pool.execute(
      `SELECT id FROM restaurants WHERE id IN (${marks}) AND status = 'active'`,
      restaurantIds,
    );
    if (restaurants.length !== restaurantIds.length) throw fail(400, 'One or more selected restaurants are unavailable');
  }
  if (input.applicableProductIds.length) {
    const marks = input.applicableProductIds.map(() => '?').join(',');
    const values = [...input.applicableProductIds];
    const restaurantFilter = restaurantIds.length
      ? ` AND restaurant_id IN (${restaurantIds.map(() => '?').join(',')})`
      : '';
    values.push(...restaurantIds);
    const [products] = await pool.execute(
      `SELECT id FROM menu_items WHERE id IN (${marks})${restaurantFilter}`,
      values,
    );
    if (products.length !== input.applicableProductIds.length) {
      throw fail(400, 'One or more selected products do not match the applicable restaurants');
    }
  }
  if (input.applicableCategories.length) {
    const marks = input.applicableCategories.map(() => '?').join(',');
    const values = [...input.applicableCategories];
    const restaurantFilter = restaurantIds.length
      ? ` AND restaurant_id IN (${restaurantIds.map(() => '?').join(',')})`
      : '';
    values.push(...restaurantIds);
    const [categories] = await pool.execute(
      `SELECT DISTINCT category FROM menu_items WHERE category IN (${marks})${restaurantFilter}`,
      values,
    );
    if (categories.length !== new Set(input.applicableCategories).size) {
      throw fail(400, 'One or more selected categories do not match the applicable restaurants');
    }
  }
  return { customerIds, restaurantIds, targetAudience };
}

async function writeAudit(executor, actorId, action, target = null) {
  await executor.execute(
    'INSERT INTO audit_logs (id, actor_id, action, target) VALUES (?, ?, ?, ?)',
    [id(), actorId || null, action, target],
  );
}

const requireAuth = asyncRoute(async (req, _res, next) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw fail(401, 'Authentication required');
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw fail(401, 'Invalid or expired access token');
  }
  const [rows] = await pool.execute(
    `SELECT id, name, email, role, status FROM users WHERE id = ? LIMIT 1`,
    [claims.sub],
  );
  if (!rows.length || rows[0].status !== 'active') throw fail(401, 'Account is unavailable');
  req.user = rows[0];
  next();
});

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(fail(403, 'You do not have permission to do this'));
    next();
  };
}

async function restaurantAccess(user, restaurantId, connection = pool) {
  const [rows] = await connection.execute('SELECT id, owner_id, status, settings FROM restaurants WHERE id = ? LIMIT 1', [restaurantId]);
  const restaurant = rows[0];
  if (!restaurant) throw fail(404, 'Restaurant not found');
  if (user.role !== 'admin' && restaurant.owner_id !== user.id) throw fail(403, 'You do not own this restaurant');
  restaurant.settings = json(restaurant.settings);
  return restaurant;
}

app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.execute('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
}));

app.post('/api/auth/signup', authLimiter, asyncRoute(async (req, res) => {
  const input = validate(signupSchema, req.body);
  const email = input.email.toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, 12);
  const userId = id();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) throw fail(409, 'An account with this email already exists');
    const [settingsRows] = await connection.execute("SELECT settings FROM platform_settings WHERE id = 'main'");
    const platform = settingsRows[0] ? json(settingsRows[0].settings) : {};
    const welcomeWallet = input.role === 'customer' ? Number(platform.welcomeWallet || 0) : 0;
    await connection.execute(
      'INSERT INTO users (id, name, email, phone, password_hash, role, wallet) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, input.name, email, input.phone || null, passwordHash, input.role, welcomeWallet],
    );
    if (welcomeWallet > 0) {
      await connection.execute(
        'INSERT INTO notifications (id, user_id, title, body) VALUES (?, ?, ?, ?)',
        [id(), userId, `Welcome to Repeato! ₹${welcomeWallet} added to your wallet`, 'Your welcome wallet credit is ready to use.'],
      );
    }
    await writeAudit(connection, userId, 'user.signup', email);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw fail(409, 'An account with this email already exists');
    throw error;
  } finally {
    connection.release();
  }
  const [rows] = await pool.execute(`SELECT ${userFields} FROM users WHERE id = ?`, [userId]);
  res.status(201).json({ user: rows[0], token: issueToken(rows[0]) });
}));

function issueToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
}

app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const input = validate(loginSchema, req.body);
  const [rows] = await pool.execute('SELECT id, name, email, phone, role, status, wallet, password_hash FROM users WHERE email = ? LIMIT 1', [input.email.toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(input.password, user.password_hash))) throw fail(401, 'Incorrect email or password');
  if (user.status !== 'active') throw fail(403, 'This account has been suspended');
  await writeAudit(pool, user.id, 'user.login.password', user.email);
  delete user.password_hash;
  res.json({ user, token: issueToken(user) });
}));

app.post('/api/auth/change-password', requireAuth, authLimiter, asyncRoute(async (req, res) => {
  const input = validate(z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  }), req.body);
  const [rows] = await pool.execute('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
  if (!rows.length || !(await bcrypt.compare(input.currentPassword, rows[0].password_hash))) {
    throw fail(400, 'Current password is incorrect');
  }
  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.user.id]);
  await writeAudit(pool, req.user.id, 'user.password.change');
  res.json({ ok: true });
}));

app.get('/api/me', requireAuth, asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(`SELECT ${userFields} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user: rows[0] });
}));

app.patch('/api/me', requireAuth, asyncRoute(async (req, res) => {
  const input = validate(z.object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(30).nullable().optional(),
  }).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required'), req.body);
  const columns = { name: 'name', phone: 'phone' };
  const fields = Object.keys(input);
  const assignments = fields.map((field) => `${columns[field]} = ?`).join(', ');
  await pool.execute(
    `UPDATE users SET ${assignments} WHERE id = ?`,
    [...fields.map((field) => input[field]), req.user.id],
  );
  const [rows] = await pool.execute(`SELECT ${userFields} FROM users WHERE id = ?`, [req.user.id]);
  await writeAudit(pool, req.user.id, 'user.profile.update');
  res.json({ user: rows[0] });
}));

app.get('/api/addresses', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const [addresses] = await pool.execute(
    'SELECT id, label, address FROM user_addresses WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
  );
  res.json({ addresses });
}));

app.post('/api/addresses', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    label: z.string().trim().min(1).max(60),
    address: z.string().trim().min(4).max(500),
  }), req.body);
  const address = { id: id(), ...input };
  await pool.execute(
    'INSERT INTO user_addresses (id, user_id, label, address) VALUES (?, ?, ?, ?)',
    [address.id, req.user.id, address.label, address.address],
  );
  res.status(201).json({ address });
}));

app.patch('/api/addresses/:addressId', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    label: z.string().trim().min(1).max(60).optional(),
    address: z.string().trim().min(4).max(500).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required'), req.body);
  const [existing] = await pool.execute(
    'SELECT id FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1',
    [req.params.addressId, req.user.id],
  );
  if (!existing.length) throw fail(404, 'Address not found');
  const fields = Object.keys(input);
  const assignments = fields.map((field) => `${field} = ?`).join(', ');
  await pool.execute(
    `UPDATE user_addresses SET ${assignments} WHERE id = ? AND user_id = ?`,
    [...fields.map((field) => input[field]), req.params.addressId, req.user.id],
  );
  const [rows] = await pool.execute(
    'SELECT id, label, address FROM user_addresses WHERE id = ? AND user_id = ?',
    [req.params.addressId, req.user.id],
  );
  res.json({ address: rows[0] });
}));

app.delete('/api/addresses/:addressId', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const [result] = await pool.execute(
    'DELETE FROM user_addresses WHERE id = ? AND user_id = ?',
    [req.params.addressId, req.user.id],
  );
  if (!result.affectedRows) throw fail(404, 'Address not found');
  res.status(204).end();
}));

app.get('/api/loyalty', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const [accountRows] = await pool.execute(
    `SELECT la.restaurant_id AS restaurantId, r.name AS restaurantName, r.type AS restaurantType,
            r.area AS restaurantArea, r.city AS restaurantCity, r.rating AS restaurantRating,
            r.rating_count AS restaurantRatingCount, r.emoji AS restaurantEmoji, r.cover AS restaurantCover,
            r.cost_for_two AS restaurantCostForTwo, r.eta AS restaurantEta, r.status AS restaurantStatus,
            r.phone AS restaurantPhone, r.address AS restaurantAddress, r.settings AS restaurantSettings,
            la.coins, la.visits,
            la.stamps, la.lifetime_spend AS lifetimeSpend, la.last_visit AS lastVisit
     FROM loyalty_accounts la JOIN restaurants r ON r.id = la.restaurant_id
     WHERE la.user_id = ? ORDER BY la.last_visit DESC, r.name`,
    [req.user.id],
  );
  const [settingsRows] = await pool.execute("SELECT settings FROM platform_settings WHERE id = 'main'");
  const platform = settingsRows[0] ? json(settingsRows[0].settings) : {};
  const tiers = Array.isArray(platform.tiers) ? [...platform.tiers].sort((a, b) => a.minVisits - b.minVisits) : [];
  const loyalty = accountRows.map((account) => {
    const tier = tiers.reduce((current, candidate) => (
      account.visits >= candidate.minVisits ? candidate : current
    ), tiers[0] || null);
    return {
      ...account,
      coins: Number(account.coins),
      tier: tier?.name || 'Bronze',
      restaurant: {
        id: account.restaurantId,
        name: account.restaurantName,
        type: account.restaurantType,
        area: account.restaurantArea,
        city: account.restaurantCity,
        rating: Number(account.restaurantRating || 0),
        ratingCount: Number(account.restaurantRatingCount || 0),
        emoji: account.restaurantEmoji,
        cover: account.restaurantCover,
        costForTwo: Number(account.restaurantCostForTwo || 0),
        eta: account.restaurantEta,
        status: account.restaurantStatus,
        phone: account.restaurantPhone,
        address: account.restaurantAddress,
        settings: json(account.restaurantSettings),
      },
    };
  });
  res.json({ loyalty });
}));

app.get('/api/coupons', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const restaurantId = req.query.restaurantId
    ? validate(z.string().uuid(), String(req.query.restaurantId))
    : null;
  const [coupons] = await pool.execute(
    `SELECT c.id, c.code, c.title, c.restaurant_id AS restaurantId, c.user_id AS userId,
            c.visible_to_customers AS visibleToCustomers, c.target_audience AS targetAudience,
            c.max_total_uses AS maxTotalUses, c.max_uses_per_customer AS maxUsesPerCustomer,
            c.starts_at AS startsAt, c.applicable_categories AS applicableCategories,
            c.applicable_products AS applicableProductIds, c.discount_type AS discountType,
            c.value, c.min_order AS minOrder, c.max_discount AS maxDiscount, c.expires_at AS expiresAt,
            (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id) AS usageCount,
            (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id AND cr.user_id = ?) AS usageCountForCustomer,
            (SELECT GROUP_CONCAT(crs.restaurant_id) FROM coupon_restaurants crs WHERE crs.coupon_id = c.id) AS applicableRestaurantIds
     FROM coupons c
     WHERE c.active = 1
       AND c.visible_to_customers = 1
       AND (c.starts_at IS NULL OR c.starts_at <= NOW())
       AND (c.expires_at IS NULL OR c.expires_at > NOW())
       AND (c.max_total_uses IS NULL OR
         (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id) < c.max_total_uses)
       AND (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id AND cr.user_id = ?) < c.max_uses_per_customer
       AND (
         c.target_audience = 'all'
         OR (c.target_audience = 'selected' AND (
           c.user_id = ? OR EXISTS (
             SELECT 1 FROM coupon_customers cc WHERE cc.coupon_id = c.id AND cc.user_id = ?
           )
         ))
         OR (c.target_audience = 'new' AND NOT EXISTS (
           SELECT 1 FROM orders o WHERE o.user_id = ? AND o.status = 'completed' AND o.payment_status = 'paid'
         ))
         OR (c.target_audience = 'existing' AND EXISTS (
           SELECT 1 FROM orders o WHERE o.user_id = ? AND o.status = 'completed' AND o.payment_status = 'paid'
         ))
       )
       AND (? IS NULL OR (
         (c.restaurant_id IS NULL AND NOT EXISTS (
           SELECT 1 FROM coupon_restaurants crs WHERE crs.coupon_id = c.id
         ))
         OR c.restaurant_id = ?
         OR EXISTS (
           SELECT 1 FROM coupon_restaurants crs WHERE crs.coupon_id = c.id AND crs.restaurant_id = ?
         )
       ))
     ORDER BY c.expires_at IS NULL, c.expires_at, c.code`,
    [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, restaurantId, restaurantId, restaurantId],
  );
  res.json({
    coupons: coupons.map((coupon) => ({
      ...coupon,
      applicableCategories: json(coupon.applicableCategories) || [],
      applicableProductIds: json(coupon.applicableProductIds) || [],
      applicableRestaurantIds: coupon.applicableRestaurantIds
        ? coupon.applicableRestaurantIds.split(',')
        : [],
      used: Number(coupon.usageCountForCustomer) > 0,
    })),
  });
}));

app.get('/api/restaurants', asyncRoute(async (req, res) => {
  const search = String(req.query.q || '').trim();
  const [rows] = await pool.execute(
    `SELECT id, name, type, cuisine, area, city, rating, rating_count, emoji, cover, cost_for_two, eta, status, phone, address, settings
     FROM restaurants WHERE status = 'active' AND (? = '' OR name LIKE ? OR cuisine LIKE ? OR area LIKE ?)
     ORDER BY name`,
    [search, `%${search}%`, `%${search}%`, `%${search}%`],
  );
  res.json({ restaurants: rows.map((row) => ({ ...row, settings: json(row.settings) })) });
}));

app.get('/api/restaurants/:restaurantId/menu', asyncRoute(async (req, res) => {
  const [restaurants] = await pool.execute('SELECT id, status FROM restaurants WHERE id = ? LIMIT 1', [req.params.restaurantId]);
  if (!restaurants.length || restaurants[0].status !== 'active') throw fail(404, 'Restaurant not found');
  const [items] = await pool.execute(
    `SELECT id, restaurant_id AS restaurantId, name, category, price, emoji, description AS \`desc\`, image, veg,
            available, bestseller FROM menu_items WHERE restaurant_id = ? ORDER BY category, name`,
    [req.params.restaurantId],
  );
  res.json({ menuItems: items });
}));

app.post('/api/restaurants', requireAuth, requireRole('restaurant'), asyncRoute(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(160), type: z.string().trim().min(2).max(60),
    cuisine: z.string().trim().max(200).default(''), area: z.string().trim().min(1).max(120),
    city: z.string().trim().min(1).max(120), phone: z.string().trim().min(7).max(30),
    address: z.string().trim().min(4).max(500),
    gstin: z.string().trim().max(20).default(''),
    fssai: z.string().trim().max(20).default(''),
    gstRate: z.number().min(0).max(28).default(5),
    serviceChargePct: z.number().min(0).max(100).default(0),
    tables: z.number().int().min(1).max(500).default(1),
    priceMarkupPct: z.number().min(0).max(200).default(0),
    packagingFee: z.number().min(0).max(100000).default(0),
    deliveryFee: z.number().min(0).max(100000).default(0),
  });
  const input = validate(schema, req.body);
  const restaurantId = id();
  const settings = {
    gstRate: input.gstRate, gstin: input.gstin, fssai: input.fssai,
    modes: { dineIn: false, delivery: false, takeaway: true },
    dineIn: { serviceChargePct: input.serviceChargePct, tables: input.tables },
    online: { priceMarkupPct: input.priceMarkupPct, packagingFee: input.packagingFee, deliveryFee: input.deliveryFee, freeDeliveryAbove: 0, minOrder: 0 },
    loyalty: { coinsPer100: 5, maxRedeemPct: 20, stampTarget: 5, stampReward: 'Free beverage', stampRewardValue: 200 },
  };
  await pool.execute(
    `INSERT INTO restaurants (id, owner_id, name, type, cuisine, area, city, phone, address, settings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [restaurantId, req.user.id, input.name, input.type, input.cuisine, input.area, input.city, input.phone, input.address, JSON.stringify(settings)],
  );
  await writeAudit(pool, req.user.id, 'restaurant.create', restaurantId);
  res.status(201).json({ restaurant: { id: restaurantId, ...input, status: 'pending', settings } });
}));

app.patch('/api/restaurants/:restaurantId', requireAuth, requireRole('restaurant', 'admin'), asyncRoute(async (req, res) => {
  const restaurant = await restaurantAccess(req.user, req.params.restaurantId);
  const schema = z.object({
    name: z.string().trim().min(2).max(160).optional(),
    type: z.string().trim().min(2).max(60).optional(),
    cuisine: z.string().trim().max(200).optional(),
    area: z.string().trim().max(120).optional(),
    city: z.string().trim().max(120).optional(),
    emoji: z.string().max(20).optional(),
    cover: z.string().max(200).optional(),
    costForTwo: z.number().nonnegative().max(10000000).optional(),
    eta: z.string().trim().max(40).optional(),
    phone: z.string().trim().max(30).optional(),
    address: z.string().trim().max(500).optional(),
    settings: z.record(z.unknown()).optional(),
    status: req.user.role === 'admin' ? z.enum(['active', 'pending', 'suspended']).optional() : z.never().optional(),
  }).strict();
  const input = validate(schema, req.body);
  const coverImage = input.settings?.coverImage;
  if (coverImage !== undefined && coverImage !== '' && (
    typeof coverImage !== 'string'
    || coverImage.length > 700000
    || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(coverImage)
  )) {
    throw fail(400, 'Restaurant image must be a compressed JPEG smaller than 700 KB.');
  }
  const { settings: settingsPatch, ...fields } = input;
  const columns = {
    name: 'name', type: 'type', cuisine: 'cuisine', area: 'area', city: 'city',
    emoji: 'emoji', cover: 'cover', costForTwo: 'cost_for_two', eta: 'eta',
    phone: 'phone', address: 'address', status: 'status',
  };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(columns)) {
    if (fields[key] !== undefined) {
      assignments.push(`${column} = ?`);
      values.push(fields[key]);
    }
  }
  const settings = settingsPatch ? { ...restaurant.settings, ...settingsPatch } : null;
  if (settings) {
    assignments.push('settings = ?');
    values.push(JSON.stringify(settings));
  }
  if (assignments.length) {
    values.push(restaurant.id);
    await pool.execute(`UPDATE restaurants SET ${assignments.join(', ')} WHERE id = ?`, values);
  }
  await writeAudit(pool, req.user.id, 'restaurant.update', restaurant.id);
  res.json({ ok: true });
}));

app.put('/api/restaurants/:restaurantId/menu/:itemId', requireAuth, requireRole('restaurant', 'admin'), asyncRoute(async (req, res) => {
  await restaurantAccess(req.user, req.params.restaurantId);
  const schema = z.object({
    name: z.string().trim().min(1).max(160), category: z.string().trim().min(1).max(80),
    price: z.number().nonnegative().max(100000), emoji: z.string().max(20).default('🍽️'),
    desc: z.string().max(1000).default(''), image: z.string().max(700000).default(''), veg: z.boolean().default(true),
    available: z.boolean().default(true), bestseller: z.boolean().default(false),
  }).strict();
  const item = validate(schema, req.body);
  const itemId = req.params.itemId === 'new' ? id() : req.params.itemId;
  await pool.execute(
    `INSERT INTO menu_items (id, restaurant_id, name, category, price, emoji, description, image, veg, available, bestseller)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), category = VALUES(category), price = VALUES(price),
       emoji = VALUES(emoji), description = VALUES(description), image = VALUES(image), veg = VALUES(veg),
       available = VALUES(available), bestseller = VALUES(bestseller)`,
    [itemId, req.params.restaurantId, item.name, item.category, item.price, item.emoji, item.desc, item.image || null, item.veg, item.available, item.bestseller],
  );
  await writeAudit(pool, req.user.id, 'menu.item.upsert', itemId);
  res.status(req.params.itemId === 'new' ? 201 : 200).json({ item: { id: itemId, restaurantId: req.params.restaurantId, ...item, image: item.image || '' } });
}));

app.delete('/api/restaurants/:restaurantId/menu/:itemId', requireAuth, requireRole('restaurant', 'admin'), asyncRoute(async (req, res) => {
  await restaurantAccess(req.user, req.params.restaurantId);
  const [result] = await pool.execute('DELETE FROM menu_items WHERE id = ? AND restaurant_id = ?', [req.params.itemId, req.params.restaurantId]);
  if (!result.affectedRows) throw fail(404, 'Menu item not found');
  await writeAudit(pool, req.user.id, 'menu.item.delete', req.params.itemId);
  res.status(204).end();
}));

app.get('/api/restaurant/profile', requireAuth, requireRole('restaurant'), asyncRoute(async (req, res) => {
  const [restaurants] = await pool.execute(
    `SELECT id, name, type, cuisine, area, city, rating, rating_count AS ratingCount, emoji, cover,
            cost_for_two AS costForTwo, eta, status, phone, address, settings, joined_at AS joinedAt
     FROM restaurants WHERE owner_id = ? ORDER BY joined_at DESC`,
    [req.user.id],
  );
  res.json({ restaurants: restaurants.map((restaurant) => ({ ...restaurant, settings: json(restaurant.settings) })) });
}));

app.get('/api/restaurant/dashboard', requireAuth, requireRole('restaurant'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(o.id) AS orders,
            COALESCE(SUM(o.status IN ('placed', 'accepted', 'preparing', 'ready', 'out_for_delivery')), 0) AS openOrders,
            COALESCE(SUM(o.status = 'completed'), 0) AS completedOrders,
            COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN o.payable ELSE 0 END), 0) AS revenue
     FROM restaurants r LEFT JOIN orders o ON o.restaurant_id = r.id
     WHERE r.owner_id = ?`,
    [req.user.id],
  );
  const [topItems] = await pool.execute(
    `SELECT oi.menu_item_id AS itemId, oi.name, SUM(oi.quantity) AS quantity,
            SUM(oi.quantity * oi.unit_price) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     JOIN restaurants r ON r.id = o.restaurant_id
     WHERE r.owner_id = ? AND o.status = 'completed'
     GROUP BY oi.menu_item_id, oi.name ORDER BY quantity DESC LIMIT 10`,
    [req.user.id],
  );
  res.json({ summary: rows[0], topItems });
}));

app.get('/api/restaurant/customers', requireAuth, requireRole('restaurant'), asyncRoute(async (req, res) => {
  const [customers] = await pool.execute(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at AS joinedAt,
            COUNT(DISTINCT CASE WHEN o.status <> 'cancelled' THEN o.id END) AS orders,
            COALESCE(SUM(CASE WHEN o.payment_status = 'paid' AND o.status <> 'cancelled'
                              THEN o.item_total ELSE 0 END), 0) AS spend,
            MAX(o.created_at) AS lastOrder,
            COALESCE(MAX(la.coins), 0) AS coins, COALESCE(MAX(la.visits), 0) AS visits,
            COALESCE(MAX(la.stamps), 0) AS stamps
     FROM restaurants r JOIN orders o ON o.restaurant_id = r.id
     JOIN users u ON u.id = o.user_id
     LEFT JOIN (
       SELECT la.user_id, SUM(la.coins) AS coins, SUM(la.visits) AS visits, SUM(la.stamps) AS stamps
       FROM loyalty_accounts la JOIN restaurants owned ON owned.id = la.restaurant_id
       WHERE owned.owner_id = ?
       GROUP BY la.user_id
     ) la ON la.user_id = u.id
     WHERE r.owner_id = ? GROUP BY u.id ORDER BY lastOrder DESC LIMIT 200`,
    [req.user.id, req.user.id],
  );
  res.json({ customers });
}));

app.get('/api/restaurants/:restaurantId/campaigns', asyncRoute(async (req, res) => {
  const [campaigns] = await pool.execute(
    `SELECT c.id, c.restaurant_id AS restaurantId, c.name, c.type, c.description, c.coupon_id AS couponId,
            c.audience, c.starts_at AS startsAt, c.ends_at AS endsAt, c.status, c.reach, c.redeemed,
            c.created_at AS createdAt
     FROM campaigns c JOIN restaurants r ON r.id = c.restaurant_id
     WHERE c.restaurant_id = ? AND r.status = 'active' AND c.status IN ('active', 'scheduled')
       AND (starts_at IS NULL OR starts_at <= NOW()) AND (ends_at IS NULL OR ends_at > NOW())
     ORDER BY c.created_at DESC`,
    [req.params.restaurantId],
  );
  res.json({ campaigns });
}));

app.get('/api/campaigns', requireAuth, asyncRoute(async (req, res) => {
  let filter = '';
  const values = [];
  if (req.user.role === 'customer') {
    filter = `WHERE r.status = 'active' AND c.status = 'active'
      AND (c.starts_at IS NULL OR c.starts_at <= NOW()) AND (c.ends_at IS NULL OR c.ends_at > NOW())`;
  } else if (req.user.role === 'restaurant') {
    filter = 'WHERE r.owner_id = ?';
    values.push(req.user.id);
  }
  const [campaigns] = await pool.execute(
    `SELECT c.id, c.restaurant_id AS restaurantId, r.name AS restaurantName, c.name, c.type,
            c.description, c.coupon_id AS couponId, c.audience, c.starts_at AS startsAt,
            c.ends_at AS endsAt, c.status, c.reach, c.redeemed, c.created_at AS createdAt
     FROM campaigns c JOIN restaurants r ON r.id = c.restaurant_id
     ${filter} ORDER BY c.created_at DESC LIMIT 200`,
    values,
  );
  res.json({ campaigns });
}));

app.post('/api/restaurants/:restaurantId/campaigns', requireAuth, requireRole('restaurant', 'admin'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    name: z.string().trim().min(2).max(160),
    type: z.string().trim().min(1).max(40),
    description: z.string().trim().max(1000).default(''),
    couponId: z.string().uuid().optional(),
    audience: z.string().trim().min(1).max(40).default('all'),
    startsAt: z.string().datetime().optional(),
    endsAt: z.string().datetime().optional(),
  }), req.body);
  const restaurant = await restaurantAccess(req.user, req.params.restaurantId);
  if (input.couponId) {
    const [coupons] = await pool.execute(
      'SELECT id FROM coupons WHERE id = ? AND (restaurant_id IS NULL OR restaurant_id = ?) LIMIT 1',
      [input.couponId, restaurant.id],
    );
    if (!coupons.length) throw fail(400, 'Coupon is not available for this restaurant');
  }
  if (input.startsAt && input.endsAt && new Date(input.endsAt) <= new Date(input.startsAt)) {
    throw fail(400, 'Campaign end time must be after its start time');
  }
  const startsAt = input.startsAt ? new Date(input.startsAt) : null;
  const endsAt = input.endsAt ? new Date(input.endsAt) : null;
  const status = endsAt && endsAt <= new Date()
    ? 'ended'
    : startsAt && startsAt > new Date() ? 'scheduled' : 'active';
  const campaignId = id();
  await pool.execute(
    `INSERT INTO campaigns (id, restaurant_id, name, type, description, coupon_id, audience, starts_at, ends_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [campaignId, restaurant.id, input.name, input.type, input.description, input.couponId || null,
      input.audience, startsAt, endsAt, status],
  );
  await writeAudit(pool, req.user.id, 'campaign.create', campaignId);
  res.status(201).json({ campaign: { id: campaignId, restaurantId: restaurant.id, ...input, status, reach: 0, redeemed: 0 } });
}));

app.patch('/api/campaigns/:campaignId', requireAuth, requireRole('restaurant', 'admin'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    status: z.enum(['active', 'paused', 'ended']).optional(),
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    audience: z.string().trim().min(1).max(40).optional(),
    startsAt: z.string().datetime().nullable().optional(),
    endsAt: z.string().datetime().nullable().optional(),
  }).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required'), req.body);
  const [rows] = await pool.execute(
    `SELECT c.id, c.restaurant_id AS restaurantId, c.starts_at AS startsAt, c.ends_at AS endsAt
     FROM campaigns c JOIN restaurants r ON r.id = c.restaurant_id
     WHERE c.id = ? AND (? = 'admin' OR r.owner_id = ?) LIMIT 1`,
    [req.params.campaignId, req.user.role, req.user.id],
  );
  const campaign = rows[0];
  if (!campaign) throw fail(404, 'Campaign not found');
  const start = input.startsAt === undefined ? campaign.startsAt : input.startsAt;
  const end = input.endsAt === undefined ? campaign.endsAt : input.endsAt;
  if (start && end && new Date(end) <= new Date(start)) throw fail(400, 'Campaign end time must be after its start time');
  const columns = { status: 'status', name: 'name', description: 'description', audience: 'audience', startsAt: 'starts_at', endsAt: 'ends_at' };
  const fields = Object.keys(input);
  const assignments = fields.map((field) => `${columns[field]} = ?`).join(', ');
  const values = fields.map((field) => {
    if (field === 'startsAt' || field === 'endsAt') return input[field] ? new Date(input[field]) : null;
    return input[field];
  });
  await pool.execute(`UPDATE campaigns SET ${assignments} WHERE id = ?`, [...values, campaign.id]);
  await writeAudit(pool, req.user.id, `campaign.update`, campaign.id);
  res.json({ ok: true });
}));

const adminOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(200),
  q: z.string().trim().max(120).default(''),
  restaurantId: z.string().trim().min(1).max(36).optional(),
  status: z.enum(['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']).optional(),
  mode: z.enum(['dine-in', 'delivery', 'takeaway']).optional(),
});

app.get('/api/orders', requireAuth, asyncRoute(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const pagination = isAdmin
    ? validate(adminOrdersQuerySchema, req.query)
    : { page: 1, limit: 200, q: '', restaurantId: undefined, status: undefined, mode: undefined };
  const conditions = [];
  const values = [];
  if (req.user.role === 'customer') {
    conditions.push('o.user_id = ?');
    values.push(req.user.id);
  } else if (req.user.role === 'restaurant') {
    conditions.push('o.restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = ?)');
    values.push(req.user.id);
  } else if (isAdmin) {
    if (pagination.q) {
      conditions.push("LOWER(CONCAT_WS(' ', o.id, u.name, u.email)) LIKE ?");
      values.push(`%${pagination.q.toLowerCase()}%`);
    }
    if (pagination.restaurantId) {
      conditions.push('o.restaurant_id = ?');
      values.push(pagination.restaurantId);
    }
    if (pagination.status) {
      conditions.push('o.status = ?');
      values.push(pagination.status);
    }
    if (pagination.mode) {
      conditions.push('o.mode = ?');
      values.push(pagination.mode);
    }
  }
  const whereSql = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
                    r.name AS restaurant_name, r.type AS restaurant_type,
                    r.area AS restaurant_area, r.city AS restaurant_city, r.rating AS restaurant_rating,
                    r.rating_count AS restaurant_rating_count, r.emoji AS restaurant_emoji,
                    r.cover AS restaurant_cover, r.cost_for_two AS restaurant_cost_for_two,
                    r.eta AS restaurant_eta, r.status AS restaurant_status,
                    r.phone AS restaurant_phone, r.address AS restaurant_address,
                    r.settings AS restaurant_settings,
                    wr.amount AS wallet_refund_amount, wr.status AS wallet_refund_status,
                    wr.created_at AS wallet_refund_created_at, wr.credited_at AS wallet_refund_credited_at,
                    rr.id AS restaurant_review_id, rr.rating AS restaurant_review_rating,
                    rr.feedback AS restaurant_review_feedback, pr.id AS platform_review_id
             FROM orders o
             JOIN users u ON u.id = o.user_id
             JOIN restaurants r ON r.id = o.restaurant_id
             LEFT JOIN wallet_refunds wr ON wr.order_id = o.id
             LEFT JOIN restaurant_reviews rr ON rr.order_id = o.id
             LEFT JOIN platform_reviews pr ON pr.order_id = o.id${whereSql}
             ORDER BY o.created_at DESC, o.id DESC
             LIMIT ? OFFSET ?`;
  const [[orders], [countRows]] = await Promise.all([
    pool.execute(sql, [...values, pagination.limit, (pagination.page - 1) * pagination.limit]),
    pool.execute(
      `SELECT COUNT(*) AS total
       FROM orders o JOIN users u ON u.id = o.user_id${whereSql}`,
      values,
    ),
  ]);
  const ids = orders.map((order) => order.id);
  let itemRows = [];
  if (ids.length) {
    const marks = ids.map(() => '?').join(',');
    [itemRows] = await pool.execute(
      `SELECT oi.*, fr.rating AS review_rating, fr.feedback AS review_feedback
       FROM order_items oi
       LEFT JOIN food_reviews fr ON fr.order_item_id = oi.id
       WHERE oi.order_id IN (${marks})`,
      ids,
    );
  }
  const itemsByOrder = new Map();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.order_id) || [];
    list.push({
      orderItemId: item.id,
      itemId: item.menu_item_id,
      name: item.name,
      emoji: item.emoji,
      qty: item.quantity,
      price: item.unit_price,
      veg: Boolean(item.veg),
      ...(req.user.role === 'customer' && item.review_rating != null
        ? { review: { rating: Number(item.review_rating), feedback: item.review_feedback } }
        : {}),
    });
    itemsByOrder.set(item.order_id, list);
  }
  res.json({ orders: orders.map((order) => ({
    id: order.id, userId: order.user_id, restaurantId: order.restaurant_id, mode: order.mode,
    table: order.table_number, address: order.delivery_address, note: order.note, status: order.status,
    customerName: order.customer_name, customerEmail: order.customer_email,
    rating: order.rating,
    ...(req.user.role === 'customer' ? {
      reviewSubmitted: Boolean(order.platform_review_id),
      restaurantReview: order.restaurant_review_id
        ? { rating: Number(order.restaurant_review_rating), feedback: order.restaurant_review_feedback }
        : null,
    } : {}),
    restaurantName: order.restaurant_name,
    restaurant: {
      id: order.restaurant_id, name: order.restaurant_name, type: order.restaurant_type,
      area: order.restaurant_area, city: order.restaurant_city, rating: Number(order.restaurant_rating || 0),
      ratingCount: Number(order.restaurant_rating_count || 0), emoji: order.restaurant_emoji,
      cover: order.restaurant_cover, costForTwo: Number(order.restaurant_cost_for_two || 0),
      eta: order.restaurant_eta, status: order.restaurant_status,
      phone: order.restaurant_phone, address: order.restaurant_address,
      settings: json(order.restaurant_settings),
    },
    createdAt: new Date(order.created_at).getTime(),
    items: itemsByOrder.get(order.id) || [],
    bill: {
      itemTotal: order.item_total, couponDiscount: order.coupon_discount, serviceCharge: order.service_charge,
      packaging: order.packaging, delivery: order.delivery_fee, gst: order.gst, gstRate: order.gst_rate,
      platformFee: order.platform_fee, coinsRedeemed: order.coins_redeemed, walletUsed: order.wallet_used,
      total: order.total, payable: order.payable,
    },
    payment: { method: order.payment_method, status: order.payment_status, txnId: order.transaction_id },
    rewards: json(order.rewards),
    walletRefund: order.wallet_refund_status ? {
      amount: Number(order.wallet_refund_amount),
      status: order.wallet_refund_status,
      createdAt: new Date(order.wallet_refund_created_at).getTime(),
      creditedAt: order.wallet_refund_credited_at ? new Date(order.wallet_refund_credited_at).getTime() : null,
    } : null,
  })), total: Number(countRows[0].total), page: pagination.page, limit: pagination.limit });
}));

app.post('/api/orders', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const schema = z.object({
    restaurantId: z.string().uuid(),
    lines: z.array(z.object({ itemId: z.string().uuid(), qty: z.number().int().min(1).max(50) })).min(1).max(50),
    requestId: z.string().uuid(),
    mode: z.literal('takeaway'),
    table: z.string().max(30).optional(),
    address: z.string().max(500).optional(),
    note: z.string().max(1000).optional(),
    couponCode: z.string().trim().max(50).optional(),
    coinsToUse: z.number().int().nonnegative().default(0),
    walletToUse: z.number().nonnegative().default(0),
    paymentMethod: z.literal('cash').default('cash'),
  });
  const input = validate(schema, req.body);
  const { requestId, ...requestData } = input;
  const requestHash = crypto.createHash('sha256').update(JSON.stringify(requestData)).digest('hex');

  const connection = await pool.getConnection();
  let responseOrder;
  try {
    await connection.beginTransaction();
    const [restaurantRows] = await connection.execute('SELECT id, owner_id, status, settings FROM restaurants WHERE id = ? FOR UPDATE', [input.restaurantId]);
    const restaurant = restaurantRows[0];
    if (!restaurant || restaurant.status !== 'active') throw fail(404, 'Restaurant is not available');
    const [existingOrders] = await connection.execute(
      'SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ? FOR UPDATE',
      [req.user.id, requestId],
    );
    if (existingOrders.length) {
      const existingOrder = existingOrders[0];
      if (existingOrder.idempotency_hash !== requestHash) throw fail(409, 'This order request was already used with different details.');
      const [existingItems] = await connection.execute('SELECT * FROM order_items WHERE order_id = ?', [existingOrder.id]);
      await connection.commit();
      return res.status(200).json({ order: orderConfirmation(existingOrder, existingItems) });
    }
    const settings = json(restaurant.settings);
    const [platformRows] = await connection.execute("SELECT settings FROM platform_settings WHERE id = 'main'");
    const platform = platformRows[0] ? json(platformRows[0].settings) : { platformFee: 0, coinValue: 1, onlineCashbackPct: 0, onlineCashbackCap: 0 };
    const itemIds = [...new Set(input.lines.map((line) => line.itemId))];
    const marks = itemIds.map(() => '?').join(',');
    const [menu] = await connection.execute(
      `SELECT id, name, category, emoji, price, veg, available FROM menu_items WHERE restaurant_id = ? AND id IN (${marks}) FOR UPDATE`,
      [input.restaurantId, ...itemIds],
    );
    const menuById = new Map(menu.map((item) => [item.id, item]));
    const lines = input.lines.map((line) => {
      const item = menuById.get(line.itemId);
      if (!item || !item.available) throw fail(400, 'One or more items are unavailable');
      const online = input.mode !== 'dine-in';
      const price = online ? Math.round(item.price * (1 + Number(settings.online?.priceMarkupPct || 0) / 100)) : item.price;
      return { item, qty: line.qty, price };
    });
    const itemTotal = round(lines.reduce((sum, line) => sum + line.qty * line.price, 0));
    if (input.mode !== 'dine-in' && itemTotal < Number(settings.online?.minOrder || 0)) throw fail(400, 'Order total is below the restaurant minimum');

    let coupon = null;
    let couponDiscount = 0;
    if (input.couponCode) {
      const [couponRows] = await connection.execute('SELECT * FROM coupons WHERE code = ? AND active = 1 FOR UPDATE', [input.couponCode.toUpperCase()]);
      coupon = couponRows[0];
      if (!coupon) throw fail(400, 'Coupon is invalid or inactive');
      const now = new Date();
      if (!coupon.visible_to_customers
        || (coupon.starts_at && new Date(coupon.starts_at) > now)
        || (coupon.expires_at && new Date(coupon.expires_at) <= now)) {
        throw fail(400, 'Coupon is not currently available');
      }

      const [[usage]] = await connection.execute(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(user_id = ?), 0) AS customerTotal
         FROM coupon_redemptions WHERE coupon_id = ? FOR UPDATE`,
        [req.user.id, coupon.id],
      );
      if (coupon.max_total_uses !== null && Number(usage.total) >= Number(coupon.max_total_uses)) {
        throw fail(400, 'This coupon has reached its usage limit');
      }
      if (Number(usage.customerTotal) >= Number(coupon.max_uses_per_customer)) {
        throw fail(400, 'You have already reached this coupon usage limit');
      }

      if (coupon.target_audience === 'selected') {
        const [assignments] = await connection.execute(
          'SELECT user_id FROM coupon_customers WHERE coupon_id = ? AND user_id = ? LIMIT 1 FOR UPDATE',
          [coupon.id, req.user.id],
        );
        if (coupon.user_id !== req.user.id && !assignments.length) {
          throw fail(403, 'This coupon is not assigned to your account');
        }
      } else if (coupon.target_audience === 'new' || coupon.target_audience === 'existing') {
        const [successfulOrders] = await connection.execute(
          `SELECT id FROM orders
           WHERE user_id = ? AND status = 'completed' AND payment_status = 'paid'
           LIMIT 1`,
          [req.user.id],
        );
        if ((coupon.target_audience === 'new' && successfulOrders.length)
          || (coupon.target_audience === 'existing' && !successfulOrders.length)) {
          throw fail(403, 'This coupon is not available for your customer account');
        }
      }

      const [restaurantAssignments] = await connection.execute(
        'SELECT restaurant_id FROM coupon_restaurants WHERE coupon_id = ? FOR UPDATE',
        [coupon.id],
      );
      const restaurantIds = restaurantAssignments.map((assignment) => assignment.restaurant_id);
      if (
        (restaurantIds.length && !restaurantIds.includes(input.restaurantId))
        || (!restaurantIds.length && coupon.restaurant_id && coupon.restaurant_id !== input.restaurantId)
      ) {
        throw fail(400, 'Coupon is not valid at this restaurant');
      }

      const applicableCategories = jsonArray(coupon.applicable_categories);
      const applicableProductIds = jsonArray(coupon.applicable_products);
      const eligibleLines = lines.filter(({ item }) => (
        (!applicableCategories.length && !applicableProductIds.length)
        || applicableCategories.includes(item.category)
        || applicableProductIds.includes(item.id)
      ));
      const eligibleSubtotal = round(eligibleLines.reduce((sum, line) => sum + line.qty * line.price, 0));
      if (!eligibleLines.length) throw fail(400, 'This coupon does not apply to the items in your order');
      if (itemTotal < coupon.min_order) throw fail(400, 'Order total does not meet the coupon minimum');
      const discount = coupon.discount_type === 'percent' ? eligibleSubtotal * coupon.value / 100 : coupon.value;
      couponDiscount = round(Math.min(discount, coupon.max_discount ?? discount, eligibleSubtotal));
    }

    const taxableItems = round(itemTotal - couponDiscount);
    const online = input.mode !== 'dine-in';
    const serviceCharge = online ? 0 : round(taxableItems * Number(settings.dineIn?.serviceChargePct || 0) / 100);
    const packaging = online && itemTotal > 0 ? Number(settings.online?.packagingFee || 0) : 0;
    const deliveryFee = input.mode === 'delivery' && taxableItems < Number(settings.online?.freeDeliveryAbove || 0)
      ? Number(settings.online?.deliveryFee || 0) : 0;
    const gstRate = Number(settings.gstRate || 0);
    const gst = round((taxableItems + serviceCharge + packaging) * gstRate / 100);
    const platformFee = online && itemTotal > 0 ? Number(platform.platformFee || 0) : 0;
    const total = round(taxableItems + serviceCharge + packaging + deliveryFee + gst + platformFee);

    const [userRows] = await connection.execute('SELECT wallet FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
    const [loyaltyRows] = await connection.execute(
      'SELECT coins, visits, stamps FROM loyalty_accounts WHERE user_id = ? AND restaurant_id = ? FOR UPDATE',
      [req.user.id, input.restaurantId],
    );
    const loyalty = loyaltyRows[0] || { coins: 0, visits: 0, stamps: 0 };
    const coinValue = Number(platform.coinValue || 1);
    const maxCoins = Math.floor(total * Number(settings.loyalty?.maxRedeemPct || 0) / 100 / coinValue);
    const coinsRedeemed = Math.min(input.coinsToUse, Number(loyalty.coins), maxCoins);
    const coinsValue = coinsRedeemed * coinValue;
    const walletUsed = round(Math.min(input.walletToUse, Number(userRows[0].wallet), total - coinsValue));
    const payable = round(Math.max(0, total - coinsValue - walletUsed));
    if (input.paymentMethod === 'wallet' && payable > 0) {
      throw fail(400, 'Wallet balance does not cover the remaining amount');
    }

    const orderId = `RP${crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const paymentStatus = payable === 0 ? 'paid' : 'pending';
    await connection.execute(
      `INSERT INTO orders
       (id, user_id, restaurant_id, idempotency_key, idempotency_hash, mode, table_number, delivery_address, note, status, payment_method, payment_status,
        item_total, coupon_id, coupon_discount, service_charge, packaging, delivery_fee, gst, gst_rate, platform_fee,
        coins_redeemed, wallet_used, total, payable, rewards)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'placed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderId, req.user.id, input.restaurantId, requestId, requestHash, input.mode, input.table || null, input.address || null, input.note || null,
        input.paymentMethod, paymentStatus, itemTotal, coupon?.id || null, couponDiscount, serviceCharge, packaging,
        deliveryFee, gst, gstRate, platformFee, coinsRedeemed, walletUsed, total, payable, JSON.stringify({ coins: 0, cashback: 0 })],
    );
    for (const line of lines) {
      await connection.execute(
        `INSERT INTO order_items (id, order_id, menu_item_id, name, emoji, quantity, unit_price, veg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id(), orderId, line.item.id, line.item.name, line.item.emoji, line.qty, line.price, line.item.veg],
      );
    }
    await connection.execute('UPDATE users SET wallet = wallet - ? WHERE id = ?', [walletUsed, req.user.id]);
    await connection.execute(
      `INSERT INTO loyalty_accounts (user_id, restaurant_id, coins, visits, stamps, lifetime_spend)
       VALUES (?, ?, ?, 0, 0, 0) ON DUPLICATE KEY UPDATE coins = coins - VALUES(coins)`,
      [req.user.id, input.restaurantId, coinsRedeemed],
    );
    if (coupon) {
      await connection.execute('INSERT INTO coupon_redemptions (id, coupon_id, user_id, order_id) VALUES (?, ?, ?, ?)', [id(), coupon.id, req.user.id, orderId]);
      await connection.execute(
        `UPDATE campaigns SET redeemed = redeemed + 1
         WHERE coupon_id = ? AND restaurant_id = ? AND status = 'active'`,
        [coupon.id, input.restaurantId],
      );
    }
    await writeAudit(connection, req.user.id, 'order.create', orderId);
    responseOrder = {
      id: orderId,
      userId: req.user.id,
      restaurantId: input.restaurantId,
      mode: input.mode,
      note: input.note || null,
      status: 'placed',
      rating: null,
      createdAt: Date.now(),
      items: lines.map(({ item, qty, price }) => ({
        itemId: item.id,
        name: item.name,
        emoji: item.emoji,
        qty,
        price,
        veg: Boolean(item.veg),
      })),
      bill: {
        itemTotal,
        couponDiscount,
        serviceCharge,
        packaging,
        delivery: deliveryFee,
        gst,
        gstRate,
        platformFee,
        coinsRedeemed,
        walletUsed,
        total,
        payable,
      },
      payment: { method: input.paymentMethod, status: paymentStatus, txnId: null },
      rewards: { coins: 0, cashback: 0 },
    };
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      const [existingOrders] = await pool.execute(
        'SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ?',
        [req.user.id, requestId],
      );
      if (existingOrders.length) {
        const existingOrder = existingOrders[0];
        if (existingOrder.idempotency_hash !== requestHash) throw fail(409, 'This order request was already used with different details.');
        const [existingItems] = await pool.execute('SELECT * FROM order_items WHERE order_id = ?', [existingOrder.id]);
        return res.status(200).json({ order: orderConfirmation(existingOrder, existingItems) });
      }
    }
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({ order: responseOrder });
}));

app.get('/api/orders/:orderId', requireAuth, asyncRoute(async (req, res) => {
  const includeReviewDetails = req.user.role === 'customer';
  let access = '1 = 1';
  const values = [req.params.orderId];
  if (req.user.role === 'customer') {
    access = 'o.user_id = ?';
    values.push(req.user.id);
  } else if (req.user.role === 'restaurant') {
    access = 'r.owner_id = ?';
    values.push(req.user.id);
  }
  const [rows] = await pool.execute(
    `SELECT o.*, r.name AS restaurant_name, r.type AS restaurant_type,
            r.area AS restaurant_area, r.city AS restaurant_city, r.rating AS restaurant_rating,
            r.rating_count AS restaurant_rating_count, r.emoji AS restaurant_emoji,
            r.cover AS restaurant_cover, r.cost_for_two AS restaurant_cost_for_two,
            r.eta AS restaurant_eta, r.status AS restaurant_status,
            r.phone AS restaurant_phone, r.address AS restaurant_address,
            r.settings AS restaurant_settings,
            wr.amount AS wallet_refund_amount, wr.status AS wallet_refund_status,
            wr.created_at AS wallet_refund_created_at, wr.credited_at AS wallet_refund_credited_at,
            rr.id AS restaurant_review_id, rr.rating AS restaurant_review_rating,
            rr.feedback AS restaurant_review_feedback, pr.id AS platform_review_id
     FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
     LEFT JOIN wallet_refunds wr ON wr.order_id = o.id
     LEFT JOIN restaurant_reviews rr ON rr.order_id = o.id
     LEFT JOIN platform_reviews pr ON pr.order_id = o.id
     WHERE o.id = ? AND ${access} LIMIT 1`,
    values,
  );
  const order = rows[0];
  if (!order) throw fail(404, 'Order not found');
  const [items] = await pool.execute(
    `SELECT oi.id AS orderItemId, oi.menu_item_id AS itemId, oi.name, oi.emoji,
            oi.quantity AS qty, oi.unit_price AS price, oi.veg,
            fr.rating AS review_rating, fr.feedback AS review_feedback
     FROM order_items oi
     LEFT JOIN food_reviews fr ON fr.order_item_id = oi.id
     WHERE oi.order_id = ? ORDER BY oi.name`,
    [order.id],
  );
  res.json({
    order: {
      id: order.id,
      userId: order.user_id,
      restaurantId: order.restaurant_id,
      restaurantName: order.restaurant_name,
      restaurant: {
        id: order.restaurant_id, name: order.restaurant_name, type: order.restaurant_type,
        area: order.restaurant_area, city: order.restaurant_city, rating: Number(order.restaurant_rating || 0),
        ratingCount: Number(order.restaurant_rating_count || 0), emoji: order.restaurant_emoji,
        cover: order.restaurant_cover, costForTwo: Number(order.restaurant_cost_for_two || 0),
        eta: order.restaurant_eta, status: order.restaurant_status,
        phone: order.restaurant_phone, address: order.restaurant_address,
        settings: json(order.restaurant_settings),
      },
      mode: order.mode,
      table: order.table_number,
      address: order.delivery_address,
      note: order.note,
      status: order.status,
      rating: order.rating,
      ...(includeReviewDetails ? {
        reviewSubmitted: Boolean(order.platform_review_id),
        restaurantReview: order.restaurant_review_id
          ? { rating: Number(order.restaurant_review_rating), feedback: order.restaurant_review_feedback }
          : null,
      } : {}),
      createdAt: new Date(order.created_at).getTime(),
      items: items.map((item) => ({
        orderItemId: item.orderItemId,
        itemId: item.itemId,
        name: item.name,
        emoji: item.emoji,
        qty: item.qty,
        price: item.price,
        veg: Boolean(item.veg),
        ...(includeReviewDetails && item.review_rating != null
          ? { review: { rating: Number(item.review_rating), feedback: item.review_feedback } }
          : {}),
      })),
      bill: {
        itemTotal: order.item_total,
        couponDiscount: order.coupon_discount,
        serviceCharge: order.service_charge,
        packaging: order.packaging,
        delivery: order.delivery_fee,
        gst: order.gst,
        gstRate: order.gst_rate,
        platformFee: order.platform_fee,
        coinsRedeemed: order.coins_redeemed,
        walletUsed: order.wallet_used,
        total: order.total,
        payable: order.payable,
      },
      payment: { method: order.payment_method, status: order.payment_status, txnId: order.transaction_id },
      rewards: json(order.rewards),
      walletRefund: order.wallet_refund_status ? {
        amount: Number(order.wallet_refund_amount),
        status: order.wallet_refund_status,
        createdAt: new Date(order.wallet_refund_created_at).getTime(),
        creditedAt: order.wallet_refund_credited_at ? new Date(order.wallet_refund_credited_at).getTime() : null,
      } : null,
    },
  });
}));

async function refreshRestaurantRating(connection, restaurantId) {
  const [aggregates] = await connection.execute(
    'SELECT ROUND(AVG(rating), 2) AS rating, COUNT(*) AS ratingCount FROM restaurant_reviews WHERE restaurant_id = ?',
    [restaurantId],
  );
  await connection.execute(
    'UPDATE restaurants SET rating = ?, rating_count = ? WHERE id = ?',
    [Number(aggregates[0].rating || 0), Number(aggregates[0].ratingCount), restaurantId],
  );
}

app.post('/api/orders/:orderId/rating', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const { rating } = validate(z.object({ rating: z.number().int().min(1).max(5) }), req.body);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT id, restaurant_id, status, rating FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [req.params.orderId, req.user.id],
    );
    const order = rows[0];
    if (!order) throw fail(404, 'Order not found');
    if (order.status !== 'completed') throw fail(409, 'Only completed orders can be rated');
    if (order.rating !== null) throw fail(409, 'This order has already been rated');
    const [existingReviews] = await connection.execute(
      'SELECT id FROM restaurant_reviews WHERE order_id = ? LIMIT 1',
      [order.id],
    );
    if (existingReviews.length) throw fail(409, 'This order already has a restaurant review');
    await connection.execute(
      `INSERT INTO restaurant_reviews (id, order_id, customer_id, restaurant_id, rating, feedback)
       VALUES (?, ?, ?, ?, ?, '')`,
      [id(), order.id, req.user.id, order.restaurant_id, rating],
    );
    await connection.execute('UPDATE orders SET rating = ? WHERE id = ?', [rating, order.id]);
    await refreshRestaurantRating(connection, order.restaurant_id);
    await writeAudit(connection, req.user.id, 'order.rate', order.id);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({ rating });
}));

app.post('/api/orders/:orderId/reviews', requireAuth, requireRole('customer'), asyncRoute(async (req, res) => {
  const categoryReviewSchema = z.object({
    rating: z.number().int().min(1).max(5),
    feedback: z.string().trim().max(2000).default(''),
  }).strict();
  const input = validate(z.object({
    restaurant: categoryReviewSchema.nullable().optional(),
    platform: categoryReviewSchema,
    foodItems: z.array(z.object({
      orderItemId: z.string().uuid(),
      rating: z.number().int().min(1).max(5),
      feedback: z.string().trim().max(2000).default(''),
    }).strict()).min(1).max(50),
  }).strict(), req.body);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute(
      'SELECT id, restaurant_id, status FROM orders WHERE id = ? AND user_id = ? FOR UPDATE',
      [req.params.orderId, req.user.id],
    );
    const order = orders[0];
    if (!order) throw fail(404, 'Order not found');
    if (order.status !== 'completed') throw fail(409, 'Only completed orders can be reviewed');

    const [orderItems] = await connection.execute(
      'SELECT id, menu_item_id, name FROM order_items WHERE order_id = ? ORDER BY id FOR UPDATE',
      [order.id],
    );
    if (!orderItems.length) throw fail(409, 'This order has no items to review');

    const submittedIds = new Set(input.foodItems.map((item) => item.orderItemId));
    if (submittedIds.size !== input.foodItems.length
      || submittedIds.size !== orderItems.length
      || orderItems.some((item) => !submittedIds.has(item.id))) {
      throw fail(400, 'Submit one food rating for every item in this order');
    }

    const [existingRestaurantReviews] = await connection.execute(
      'SELECT id FROM restaurant_reviews WHERE order_id = ? LIMIT 1',
      [order.id],
    );
    const restaurantAlreadyReviewed = existingRestaurantReviews.length > 0;
    if (restaurantAlreadyReviewed && input.restaurant) {
      throw fail(409, 'This order already has a restaurant review');
    }
    if (!restaurantAlreadyReviewed && !input.restaurant) {
      throw fail(400, 'A restaurant rating is required');
    }

    const [existingPlatformReviews] = await connection.execute(
      'SELECT id FROM platform_reviews WHERE order_id = ? LIMIT 1',
      [order.id],
    );
    if (existingPlatformReviews.length) throw fail(409, 'This order already has a platform review');
    const [existingFoodReviews] = await connection.execute(
      'SELECT id FROM food_reviews WHERE order_id = ? LIMIT 1',
      [order.id],
    );
    if (existingFoodReviews.length) throw fail(409, 'This order already has food reviews');

    if (input.restaurant) {
      await connection.execute(
        `INSERT INTO restaurant_reviews (id, order_id, customer_id, restaurant_id, rating, feedback)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id(), order.id, req.user.id, order.restaurant_id, input.restaurant.rating, input.restaurant.feedback],
      );
      await connection.execute('UPDATE orders SET rating = ? WHERE id = ?', [input.restaurant.rating, order.id]);
      await refreshRestaurantRating(connection, order.restaurant_id);
    }
    await connection.execute(
      `INSERT INTO platform_reviews (id, order_id, customer_id, rating, feedback)
       VALUES (?, ?, ?, ?, ?)`,
      [id(), order.id, req.user.id, input.platform.rating, input.platform.feedback],
    );

    const submittedById = new Map(input.foodItems.map((item) => [item.orderItemId, item]));
    for (const item of orderItems) {
      const review = submittedById.get(item.id);
      await connection.execute(
        `INSERT INTO food_reviews
         (id, order_id, order_item_id, customer_id, restaurant_id, menu_item_id, product_name, rating, feedback)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id(), order.id, item.id, req.user.id, order.restaurant_id, item.menu_item_id, item.name, review.rating, review.feedback],
      );
    }

    await writeAudit(connection, req.user.id, 'order.review', order.id);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({ ok: true });
}));

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

app.patch('/api/orders/:orderId/status', requireAuth, requireRole('customer', 'restaurant', 'admin'), asyncRoute(async (req, res) => {
  const input = validate(z.object({ status: z.enum(['accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']) }), req.body);
  const allowed = {
    placed: ['accepted', 'cancelled'], accepted: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'], ready: ['out_for_delivery', 'completed'],
    out_for_delivery: ['completed'], completed: [], cancelled: [],
  };
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute(
      `SELECT o.id, o.user_id, o.restaurant_id, o.status AS order_status, o.wallet_used, o.coins_redeemed,
              o.payment_status, o.payment_method, o.payable, o.mode, o.item_total,
              o.rewards, r.owner_id
       FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
       WHERE o.id = ? FOR UPDATE`,
      [req.params.orderId],
    );
    const order = orders[0];
    if (!order) throw fail(404, 'Order not found');
    const ownsOrder = req.user.role === 'customer'
      ? order.user_id === req.user.id && input.status === 'cancelled'
      : req.user.role === 'admin' || order.owner_id === req.user.id;
    if (!ownsOrder) throw fail(403, 'You do not have permission to change this order');
    if (!allowed[order.order_status]?.includes(input.status)) throw fail(409, 'This order status transition is not allowed');

    let paymentStatus = order.payment_status;
    if (input.status === 'completed' && order.payment_method === 'cash' && paymentStatus === 'pending') {
      paymentStatus = 'paid';
    }
    if (input.status === 'completed' && paymentStatus !== 'paid') {
      throw fail(409, 'Payment must be confirmed before completing this order');
    }
    await connection.execute('UPDATE orders SET status = ?, payment_status = ? WHERE id = ?', [
      input.status,
      input.status === 'cancelled' && paymentStatus === 'paid' ? 'refunded' : paymentStatus,
      order.id,
    ]);
    if (input.status === 'completed') {
      const [restaurantRows] = await connection.execute(
        'SELECT settings FROM restaurants WHERE id = ? FOR UPDATE',
        [order.restaurant_id],
      );
      const settings = json(restaurantRows[0].settings);
      const [platformRows] = await connection.execute("SELECT settings FROM platform_settings WHERE id = 'main'");
      const platform = platformRows[0] ? json(platformRows[0].settings) : {};
      const [loyaltyRows] = await connection.execute(
        'SELECT coins, visits, stamps FROM loyalty_accounts WHERE user_id = ? AND restaurant_id = ? FOR UPDATE',
        [order.user_id, order.restaurant_id],
      );
      const loyalty = loyaltyRows[0] || { coins: 0, visits: 0, stamps: 0 };
      const tiers = Array.isArray(platform.tiers) ? [...platform.tiers].sort((a, b) => a.minVisits - b.minVisits) : [];
      const visitsAfterOrder = Number(loyalty.visits) + 1;
      const tier = tiers.reduce((current, candidate) => (
        visitsAfterOrder >= candidate.minVisits ? candidate : current
      ), tiers[0] || null);
      const coinsEarned = Math.floor(
        (Number(order.item_total) / 100) *
        Number(settings.loyalty?.coinsPer100 || 0) *
        Number(tier?.multiplier || 1),
      );
      const stampTarget = Number(settings.loyalty?.stampTarget || 0);
      const nextStamps = Number(loyalty.stamps) + (stampTarget > 0 ? 1 : 0);
      const stampRewardEarned = stampTarget > 0 && nextStamps >= stampTarget;
      const stampsAfterOrder = stampRewardEarned ? 0 : nextStamps;
      const cashback = order.mode !== 'dine-in'
        ? round(Math.min(
          Number(order.payable) * Number(platform.onlineCashbackPct || 0) / 100,
          Number(platform.onlineCashbackCap || 0),
        ))
        : 0;
      const rewards = {
        coins: coinsEarned,
        cashback,
        stamps: stampTarget > 0 ? 1 : 0,
        stampReward: stampRewardEarned ? settings.loyalty?.stampReward || 'Loyalty reward' : null,
      };
      await connection.execute(
        `INSERT INTO loyalty_accounts (user_id, restaurant_id, coins, visits, stamps, lifetime_spend, last_visit)
         VALUES (?, ?, ?, 1, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE coins = coins + VALUES(coins), visits = visits + 1,
           stamps = VALUES(stamps), lifetime_spend = lifetime_spend + VALUES(lifetime_spend), last_visit = NOW()`,
        [order.user_id, order.restaurant_id, coinsEarned, stampsAfterOrder, order.item_total],
      );
      if (cashback > 0) {
        await connection.execute('UPDATE users SET wallet = wallet + ? WHERE id = ?', [cashback, order.user_id]);
      }
      await connection.execute('UPDATE orders SET rewards = ? WHERE id = ?', [JSON.stringify(rewards), order.id]);
      const notice = stampRewardEarned
        ? `Your order is complete. You earned ${coinsEarned} coins and unlocked ${rewards.stampReward}.`
        : `Your order is complete. You earned ${coinsEarned} coins${cashback ? ` and ₹${cashback} cashback` : ''}.`;
      await connection.execute(
        'INSERT INTO notifications (id, user_id, title, body) VALUES (?, ?, ?, ?)',
        [id(), order.user_id, 'Order completed', notice],
      );
    }
    if (input.status === 'cancelled') {
      if (Number(order.wallet_used) > 0) {
        await connection.execute(
          `INSERT INTO wallet_refunds (id, order_id, user_id, amount, status)
           VALUES (?, ?, ?, ?, 'pending')`,
          [id(), order.id, order.user_id, order.wallet_used],
        );
      }
      if (order.coins_redeemed > 0) {
        await connection.execute(
          'UPDATE loyalty_accounts SET coins = coins + ? WHERE user_id = ? AND restaurant_id = ?',
          [order.coins_redeemed, order.user_id, order.restaurant_id],
        );
      }
      await connection.execute('DELETE FROM coupon_redemptions WHERE order_id = ?', [order.id]);
    }
    await writeAudit(connection, req.user.id, `order.status.${input.status}`, order.id);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ ok: true, status: input.status });
}));

async function processPendingWalletRefunds() {
  const [refunds] = await pool.execute(
    "SELECT id FROM wallet_refunds WHERE status = 'pending' ORDER BY created_at LIMIT 50",
  );
  for (const refund of refunds) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        "SELECT id, user_id, amount FROM wallet_refunds WHERE id = ? AND status = 'pending' FOR UPDATE",
        [refund.id],
      );
      const pending = rows[0];
      if (!pending) {
        await connection.commit();
        continue;
      }
      const [credit] = await connection.execute(
        'UPDATE users SET wallet = wallet + ? WHERE id = ?',
        [pending.amount, pending.user_id],
      );
      if (credit.affectedRows !== 1) throw new Error(`Wallet refund ${pending.id} has no matching user`);
      const [update] = await connection.execute(
        "UPDATE wallet_refunds SET status = 'successful', credited_at = NOW() WHERE id = ? AND status = 'pending'",
        [pending.id],
      );
      if (update.affectedRows !== 1) throw new Error(`Wallet refund ${pending.id} could not be marked successful`);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

app.get('/api/notifications', requireAuth, asyncRoute(async (req, res) => {
  const [notifications] = await pool.execute(
    'SELECT id, title, body, is_read AS `read`, created_at AS `at` FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    [req.user.id],
  );
  res.json({ notifications });
}));

app.patch('/api/notifications/read', requireAuth, asyncRoute(async (req, res) => {
  await pool.execute('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
}));

const salesDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Invalid date');
const salesFilterShape = z.object({
  from: salesDateSchema.optional(),
  to: salesDateSchema.optional(),
  restaurantId: z.string().min(1).max(36).optional(),
});
const validateSalesRange = (filters) => !filters.from || !filters.to || filters.from <= filters.to;
const salesFilterSchema = salesFilterShape.refine(validateSalesRange, {
  message: 'The start date must not be after the end date',
});
const salesQuerySchema = salesFilterShape.extend({
  productPage: z.coerce.number().int().min(1).default(1),
  productLimit: z.coerce.number().int().min(1).max(100).default(20),
  productQuery: z.string().trim().max(120).default(''),
  orderPage: z.coerce.number().int().min(1).default(1),
  orderLimit: z.coerce.number().int().min(1).max(100).default(20),
}).refine(validateSalesRange, { message: 'The start date must not be after the end date' });

function salesOrderFilters(alias, filters) {
  const clauses = [];
  const values = [];
  if (filters.from) {
    clauses.push(`${alias}.created_at >= ?`);
    values.push(`${filters.from} 00:00:00`);
  }
  if (filters.to) {
    clauses.push(`${alias}.created_at < DATE_ADD(?, INTERVAL 1 DAY)`);
    values.push(`${filters.to} 00:00:00`);
  }
  if (filters.restaurantId) {
    clauses.push(`${alias}.restaurant_id = ?`);
    values.push(filters.restaurantId);
  }
  return { sql: clauses.length ? ` AND ${clauses.join(' AND ')}` : '', values };
}

function salesRangeQuery(query) {
  return validate(salesFilterSchema, {
    ...(query.from ? { from: String(query.from) } : {}),
    ...(query.to ? { to: String(query.to) } : {}),
    ...(query.restaurantId ? { restaurantId: String(query.restaurantId) } : {}),
  });
}

function configuredCommissionPct(settingsRow) {
  const settings = settingsRow ? json(settingsRow.settings) : null;
  const commissionPct = Number(settings?.commissionPct);
  if (!Number.isFinite(commissionPct) || commissionPct < 0 || commissionPct > 100) {
    throw fail(503, 'A valid platform commission rate is required to calculate Repeato fee revenue.');
  }
  return commissionPct;
}

app.get('/api/admin/sales', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(salesQuerySchema, req.query);
  const eligible = "o.status = 'completed' AND o.payment_status = 'paid'";
  const orderFilter = salesOrderFilters('o', input);
  const restaurantConstraint = input.restaurantId ? 'WHERE r.id = ?' : '';
  const restaurantValues = input.restaurantId ? [input.restaurantId] : [];
  const [[platformSettingsRows], [restaurantCountRows], [restaurantOptions]] = await Promise.all([
    pool.execute("SELECT settings FROM platform_settings WHERE id = 'main'"),
    pool.execute('SELECT COUNT(*) AS total FROM restaurants'),
    pool.execute('SELECT id, name FROM restaurants ORDER BY name'),
  ]);
  const platformSettings = platformSettingsRows[0];
  const commissionPct = configuredCommissionPct(platformSettings);
  const restaurantCount = restaurantCountRows[0];
  const [restaurantRecords] = await pool.execute(
    `SELECT r.id, r.name, r.status,
            COUNT(o.id) AS totalOrders,
            COALESCE(SUM(o.status IN ('placed', 'accepted', 'preparing', 'ready', 'out_for_delivery')), 0) AS pendingOrders,
            COALESCE(SUM(o.status = 'completed'), 0) AS completedOrders,
            COALESCE(SUM(o.status = 'cancelled'), 0) AS cancelledOrders,
            COALESCE(SUM(${eligible}), 0) AS eligibleCompletedOrders,
            COALESCE(SUM(CASE WHEN ${eligible} THEN o.total ELSE 0 END), 0) AS orderValue,
            COALESCE(SUM(CASE WHEN ${eligible} THEN o.item_total ELSE 0 END), 0) AS restaurantSales,
            COALESCE(SUM(CASE WHEN ${eligible} THEN o.platform_fee ELSE 0 END), 0) AS platformFees,
            COALESCE(SUM(CASE WHEN ${eligible} THEN order_items_summary.items_sold ELSE 0 END), 0) AS totalItemsSold
     FROM restaurants r
     LEFT JOIN orders o ON o.restaurant_id = r.id${orderFilter.sql}
     LEFT JOIN (
       SELECT order_id, SUM(quantity) AS items_sold
       FROM order_items GROUP BY order_id
     ) order_items_summary ON order_items_summary.order_id = o.id
     ${restaurantConstraint}
     GROUP BY r.id, r.name, r.status
     ORDER BY orderValue DESC, r.name`,
    [...orderFilter.values, ...restaurantValues],
  );
  const restaurants = restaurantRecords.map((row) => {
    const eligibleCompletedOrders = Number(row.eligibleCompletedOrders);
    const restaurantSales = Number(row.restaurantSales);
    return {
      ...row,
      totalOrders: Number(row.totalOrders),
      pendingOrders: Number(row.pendingOrders),
      completedOrders: Number(row.completedOrders),
      cancelledOrders: Number(row.cancelledOrders),
      eligibleCompletedOrders,
      orderValue: Number(row.orderValue),
      restaurantSales,
      platformFees: Number(row.platformFees),
      platformRevenue: Number(row.platformFees) + (restaurantSales * commissionPct) / 100,
      totalItemsSold: Number(row.totalItemsSold),
      averageOrderValue: eligibleCompletedOrders ? Number(row.orderValue) / eligibleCompletedOrders : 0,
    };
  });
  const totals = restaurants.reduce((result, restaurant) => ({
    totalOrders: result.totalOrders + restaurant.totalOrders,
    pendingOrders: result.pendingOrders + restaurant.pendingOrders,
    completedOrders: result.completedOrders + restaurant.completedOrders,
    cancelledOrders: result.cancelledOrders + restaurant.cancelledOrders,
    eligibleCompletedOrders: result.eligibleCompletedOrders + restaurant.eligibleCompletedOrders,
    orderValue: result.orderValue + restaurant.orderValue,
    restaurantSales: result.restaurantSales + restaurant.restaurantSales,
    platformRevenue: result.platformRevenue + restaurant.platformRevenue,
    totalItemsSold: result.totalItemsSold + restaurant.totalItemsSold,
  }), {
    totalOrders: 0, pendingOrders: 0, completedOrders: 0, cancelledOrders: 0,
    eligibleCompletedOrders: 0, orderValue: 0, restaurantSales: 0, platformRevenue: 0, totalItemsSold: 0,
  });
  const mostSellingRestaurant = restaurants.reduce(
    (best, restaurant) => restaurant.restaurantSales > (best?.restaurantSales || 0) ? restaurant : best,
    null,
  );

  const productFilter = salesOrderFilters('o', input);
  const productSearch = input.productQuery
    ? ' AND (oi.name LIKE ? OR r.name LIKE ? OR o.id LIKE ?)'
    : '';
  const productSearchValues = input.productQuery
    ? [`%${input.productQuery}%`, `%${input.productQuery}%`, `%${input.productQuery}%`]
    : [];
  const productWhere = `WHERE ${eligible}${productFilter.sql}${productSearch}`;
  const [
    [productCountRows],
    [products],
    [topProducts],
    [dailySalesDescending],
    [weeklySalesDescending],
    [monthlySalesDescending],
    [statusRows],
  ] = await Promise.all([
    pool.execute(
      `SELECT COUNT(*) AS total
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
       ${productWhere}`,
      [...productFilter.values, ...productSearchValues],
    ),
    pool.execute(
      `SELECT oi.id, oi.menu_item_id AS menuItemId, o.id AS orderId, oi.name AS productName,
              oi.emoji, mi.image AS productImage, oi.quantity AS quantitySold,
              oi.unit_price AS unitPrice, oi.quantity * oi.unit_price AS totalProductSales,
              r.id AS restaurantId, r.name AS restaurantName, o.created_at AS orderDate
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
       LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
       ${productWhere}
       ORDER BY o.created_at DESC, oi.id
       LIMIT ? OFFSET ?`,
      [...productFilter.values, ...productSearchValues, input.productLimit, (input.productPage - 1) * input.productLimit],
    ),
    pool.execute(
      `SELECT r.id AS restaurantId, r.name AS restaurantName,
              COALESCE(oi.menu_item_id, CONCAT('deleted:', oi.name)) AS id,
              oi.name AS productName, SUM(oi.quantity) AS quantitySold,
              SUM(oi.quantity * oi.unit_price) AS totalSales
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
       WHERE ${eligible}${orderFilter.sql}
       GROUP BY r.id, r.name, COALESCE(oi.menu_item_id, CONCAT('deleted:', oi.name)), oi.name
       ORDER BY quantitySold DESC, totalSales DESC, oi.name
       LIMIT 10`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT DATE(o.created_at) AS date,
              COUNT(*) AS orders, SUM(o.total) AS orderValue,
              SUM(o.item_total) AS restaurantSales
       FROM orders o
       WHERE ${eligible}${orderFilter.sql}
       GROUP BY DATE(o.created_at)
       ORDER BY DATE(o.created_at) DESC LIMIT 90`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT DATE_FORMAT(MIN(o.created_at), '%x-W%v') AS week,
              COUNT(*) AS orders, SUM(o.total) AS orderValue,
              SUM(o.item_total) AS restaurantSales
       FROM orders o
       WHERE ${eligible}${orderFilter.sql}
       GROUP BY YEARWEEK(o.created_at, 1)
       ORDER BY YEARWEEK(o.created_at, 1) DESC LIMIT 52`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS month,
              COUNT(*) AS orders, SUM(o.total) AS orderValue,
              SUM(o.item_total) AS restaurantSales
       FROM orders o
       WHERE ${eligible}${orderFilter.sql}
       GROUP BY DATE_FORMAT(o.created_at, '%Y-%m')
       ORDER BY month DESC LIMIT 24`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT o.status, COUNT(*) AS total
       FROM orders o WHERE 1 = 1${orderFilter.sql}
       GROUP BY o.status ORDER BY o.status`,
      orderFilter.values,
    ),
  ]);
  const toSalesPoints = (rows, key) => rows.slice().reverse().map((row) => ({
    [key]: row[key],
    orders: Number(row.orders),
    orderValue: Number(row.orderValue),
    restaurantSales: Number(row.restaurantSales),
  }));

  res.json({
    summary: {
      ...totals,
      averageOrderValue: totals.eligibleCompletedOrders ? totals.orderValue / totals.eligibleCompletedOrders : 0,
      registeredRestaurants: Number(restaurantCount.total),
      mostSellingRestaurant,
      mostSellingFoodItem: topProducts[0] ? {
        ...topProducts[0],
        quantitySold: Number(topProducts[0].quantitySold),
        totalSales: Number(topProducts[0].totalSales),
      } : null,
      commissionPct,
    },
    restaurants,
    restaurantOptions,
    products: products.map((product) => ({
      ...product,
      quantitySold: Number(product.quantitySold),
      unitPrice: Number(product.unitPrice),
      totalProductSales: Number(product.totalProductSales),
      orderDate: new Date(product.orderDate).getTime(),
    })),
    productTotal: Number(productCountRows[0].total),
    productPage: input.productPage,
    productLimit: input.productLimit,
    topProducts: topProducts.map((product) => ({
      ...product,
      quantitySold: Number(product.quantitySold),
      totalSales: Number(product.totalSales),
    })),
    dailySales: toSalesPoints(dailySalesDescending, 'date'),
    weeklySales: toSalesPoints(weeklySalesDescending, 'week'),
    monthlySales: toSalesPoints(monthlySalesDescending, 'month'),
    statusDistribution: statusRows.map((row) => ({ status: row.status, total: Number(row.total) })),
  });
}));

app.get('/api/admin/sales/restaurants/:restaurantId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const filters = salesRangeQuery(req.query);
  const input = validate(salesQuerySchema, {
    ...req.query,
    restaurantId: req.params.restaurantId,
  });
  const eligible = "o.status = 'completed' AND o.payment_status = 'paid'";
  const orderFilter = salesOrderFilters('o', { ...filters, restaurantId: req.params.restaurantId });
  const [restaurantRows] = await pool.execute(
    `SELECT r.id, r.name, r.type, r.cuisine, r.area, r.city, r.status, r.rating,
            r.rating_count AS ratingCount, r.emoji, r.cover, r.phone, r.address,
            r.joined_at AS joinedAt, u.name AS ownerName, u.email AS ownerEmail
     FROM restaurants r JOIN users u ON u.id = r.owner_id
     WHERE r.id = ? LIMIT 1`,
    [req.params.restaurantId],
  );
  const restaurant = restaurantRows[0];
  if (!restaurant) throw fail(404, 'Restaurant not found');

  const [
    [summaryRows],
    [platformSettingsRows],
    [itemCountRows],
    [bestSellingProducts],
    [dailySalesDescending],
    [monthlySalesDescending],
    [reviewSummaryRows],
    [reviews],
    [orderCountRows],
    [orders],
  ] = await Promise.all([
    pool.execute(
      `SELECT COUNT(*) AS totalOrders,
              COALESCE(SUM(o.status IN ('placed', 'accepted', 'preparing', 'ready', 'out_for_delivery')), 0) AS pendingOrders,
              COALESCE(SUM(o.status = 'completed'), 0) AS completedOrders,
              COALESCE(SUM(o.status = 'cancelled'), 0) AS cancelledOrders,
              COALESCE(SUM(${eligible}), 0) AS eligibleCompletedOrders,
              COALESCE(SUM(CASE WHEN ${eligible} THEN o.total ELSE 0 END), 0) AS orderValue,
              COALESCE(SUM(CASE WHEN ${eligible} THEN o.item_total ELSE 0 END), 0) AS restaurantSales,
              COALESCE(SUM(CASE WHEN ${eligible} THEN o.platform_fee ELSE 0 END), 0) AS platformFees
       FROM orders o WHERE 1 = 1${orderFilter.sql}`,
      orderFilter.values,
    ),
    pool.execute("SELECT settings FROM platform_settings WHERE id = 'main'"),
    pool.execute(
      `SELECT COALESCE(SUM(oi.quantity), 0) AS totalItemsSold
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE ${eligible}${orderFilter.sql}`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT COALESCE(oi.menu_item_id, CONCAT('deleted:', oi.name)) AS id,
              oi.menu_item_id AS menuItemId, oi.name AS productName, oi.emoji,
              MAX(mi.image) AS productImage, SUM(oi.quantity) AS quantitySold,
              SUM(oi.quantity * oi.unit_price) AS totalSales,
              AVG(oi.unit_price) AS averageUnitPrice
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
       WHERE ${eligible}${orderFilter.sql}
       GROUP BY COALESCE(oi.menu_item_id, CONCAT('deleted:', oi.name)), oi.menu_item_id,
                oi.name, oi.emoji
       ORDER BY quantitySold DESC, totalSales DESC LIMIT 10`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT DATE(o.created_at) AS date,
              COUNT(*) AS orders, SUM(o.total) AS orderValue,
              SUM(o.item_total) AS restaurantSales
       FROM orders o WHERE ${eligible}${orderFilter.sql}
       GROUP BY DATE(o.created_at) ORDER BY DATE(o.created_at) DESC LIMIT 90`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS month,
              COUNT(*) AS orders, SUM(o.total) AS orderValue,
              SUM(o.item_total) AS restaurantSales
       FROM orders o WHERE ${eligible}${orderFilter.sql}
       GROUP BY DATE_FORMAT(o.created_at, '%Y-%m') ORDER BY month DESC LIMIT 24`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT ROUND(AVG(rating), 2) AS averageRating, COUNT(*) AS reviewCount
       FROM restaurant_reviews WHERE restaurant_id = ?`,
      [req.params.restaurantId],
    ),
    pool.execute(
      `SELECT rr.id, rr.order_id AS orderId, rr.rating, rr.feedback, rr.created_at AS createdAt,
              u.name AS customerName
       FROM restaurant_reviews rr JOIN users u ON u.id = rr.customer_id
       WHERE rr.restaurant_id = ? ORDER BY rr.created_at DESC, rr.id DESC LIMIT 20`,
      [req.params.restaurantId],
    ),
    pool.execute(
      `SELECT COUNT(*) AS total FROM orders o WHERE 1 = 1${orderFilter.sql}`,
      orderFilter.values,
    ),
    pool.execute(
      `SELECT o.id, o.status, o.payment_status AS paymentStatus, o.payment_method AS paymentMethod,
              o.item_total AS itemTotal, o.total, o.payable, o.created_at AS createdAt,
              u.name AS customerName, u.email AS customerEmail
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE 1 = 1${orderFilter.sql}
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT ? OFFSET ?`,
      [...orderFilter.values, input.orderLimit, (input.orderPage - 1) * input.orderLimit],
    ),
  ]);
  const summaryRow = summaryRows[0];
  const platformSettings = platformSettingsRows[0];
  const commissionPct = configuredCommissionPct(platformSettings);
  const eligibleCompletedOrders = Number(summaryRow.eligibleCompletedOrders);
  const restaurantSales = Number(summaryRow.restaurantSales);
  const summary = {
    ...summaryRow,
    totalOrders: Number(summaryRow.totalOrders),
    pendingOrders: Number(summaryRow.pendingOrders),
    completedOrders: Number(summaryRow.completedOrders),
    cancelledOrders: Number(summaryRow.cancelledOrders),
    eligibleCompletedOrders,
    orderValue: Number(summaryRow.orderValue),
    restaurantSales,
    platformRevenue: Number(summaryRow.platformFees) + (restaurantSales * commissionPct) / 100,
    totalItemsSold: Number(itemCountRows[0].totalItemsSold),
    averageOrderValue: eligibleCompletedOrders ? Number(summaryRow.orderValue) / eligibleCompletedOrders : 0,
    commissionPct,
  };
  const reviewSummary = reviewSummaryRows[0];
  const orderCount = orderCountRows[0];
  const toSalesPoints = (rows, key) => rows.slice().reverse().map((row) => ({
    [key]: row[key],
    orders: Number(row.orders),
    orderValue: Number(row.orderValue),
    restaurantSales: Number(row.restaurantSales),
  }));

  res.json({
    restaurant,
    summary,
    bestSellingProducts: bestSellingProducts.map((product) => ({
      ...product,
      quantitySold: Number(product.quantitySold),
      totalSales: Number(product.totalSales),
      averageUnitPrice: Number(product.averageUnitPrice),
    })),
    dailySales: toSalesPoints(dailySalesDescending, 'date'),
    monthlySales: toSalesPoints(monthlySalesDescending, 'month'),
    reviews: reviews.map((review) => ({
      ...review,
      rating: Number(review.rating),
      createdAt: new Date(review.createdAt).getTime(),
    })),
    reviewSummary: {
      averageRating: Number(reviewSummary.averageRating || 0),
      reviewCount: Number(reviewSummary.reviewCount),
    },
    orders: orders.map((order) => ({ ...order, createdAt: new Date(order.createdAt).getTime() })),
    orderTotal: Number(orderCount.total),
    orderPage: input.orderPage,
    orderLimit: input.orderLimit,
  });
}));

app.get('/api/admin/sales/export', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(salesFilterShape.extend({
    kind: z.enum(['products', 'orders']),
    search: z.string().trim().max(120).default(''),
  }).refine(validateSalesRange, { message: 'The start date must not be after the end date' }), req.query);
  const eligible = "o.status = 'completed' AND o.payment_status = 'paid'";
  const orderFilter = salesOrderFilters('o', input);
  if (input.kind === 'products') {
    const searchFilter = input.search ? ' AND (oi.name LIKE ? OR r.name LIKE ? OR o.id LIKE ?)' : '';
    const searchValues = input.search ? [`%${input.search}%`, `%${input.search}%`, `%${input.search}%`] : [];
    const [rows] = await pool.execute(
      `SELECT oi.id, o.id AS orderId, oi.name AS productName, oi.emoji,
              oi.quantity AS quantitySold, oi.unit_price AS unitPrice,
              oi.quantity * oi.unit_price AS totalProductSales, r.id AS restaurantId,
              r.name AS restaurantName, o.created_at AS orderDate
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
       WHERE ${eligible}${orderFilter.sql}${searchFilter}
       ORDER BY o.created_at DESC, oi.id`,
      [...orderFilter.values, ...searchValues],
    );
    return res.json({ rows: rows.map((row) => ({
      ...row,
      quantitySold: Number(row.quantitySold),
      unitPrice: Number(row.unitPrice),
      totalProductSales: Number(row.totalProductSales),
      orderDate: new Date(row.orderDate).toISOString(),
    })) });
  }

  const [rows] = await pool.execute(
    `SELECT o.id, o.restaurant_id AS restaurantId, r.name AS restaurantName,
            u.name AS customerName, o.status, o.payment_status AS paymentStatus,
            o.payment_method AS paymentMethod, o.item_total AS itemTotal,
            o.coupon_discount AS couponDiscount, o.platform_fee AS platformFee,
            o.gst, o.total, o.payable,
            COALESCE(item_summary.items_sold, 0) AS totalItemsSold,
            o.created_at AS orderDate
     FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
     JOIN users u ON u.id = o.user_id
     LEFT JOIN (
       SELECT order_id, SUM(quantity) AS items_sold
       FROM order_items GROUP BY order_id
     ) item_summary ON item_summary.order_id = o.id
     WHERE 1 = 1${orderFilter.sql}
     ORDER BY o.created_at DESC, o.id DESC`,
    orderFilter.values,
  );
  res.json({ rows: rows.map((row) => ({
    ...row,
    itemTotal: Number(row.itemTotal),
    couponDiscount: Number(row.couponDiscount),
    platformFee: Number(row.platformFee),
    gst: Number(row.gst),
    total: Number(row.total),
    payable: Number(row.payable),
    totalItemsSold: Number(row.totalItemsSold),
    orderDate: new Date(row.orderDate).toISOString(),
  })) });
}));

app.get('/api/admin/dashboard', requireAuth, requireRole('admin'), asyncRoute(async (_req, res) => {
  const [
    [userRows],
    [restaurantRows],
    [orderRows],
    [gmvRows],
    [paymentMethodRows],
  ] = await Promise.all([
    pool.execute(
      `SELECT COUNT(*) AS users, COALESCE(SUM(status = 'active'), 0) AS activeUsers FROM users`,
    ),
    pool.execute(
      `SELECT COUNT(*) AS restaurants, COALESCE(SUM(status = 'pending'), 0) AS pendingRestaurants,
              COALESCE(SUM(status = 'active'), 0) AS activeRestaurants FROM restaurants`,
    ),
    pool.execute(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(status = 'placed'), 0) AS newOrders,
              COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN payable ELSE 0 END), 0) AS revenue
       FROM orders`,
    ),
    pool.execute(
      `SELECT DATE(created_at) AS date, COUNT(*) AS orders, SUM(total) AS gmv
       FROM orders
       WHERE status = 'completed' AND payment_status = 'paid'
         AND created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 59 DAY)
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at)`,
    ),
    pool.execute(
      `SELECT payment_method AS method, COUNT(*) AS orderCount
       FROM orders
       WHERE status <> 'cancelled'
         AND created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 59 DAY)
       GROUP BY payment_method
       ORDER BY orderCount DESC, method`,
    ),
  ]);
  res.json({
    users: userRows[0],
    restaurants: restaurantRows[0],
    orders: orderRows[0],
    gmvLast60Days: gmvRows.map((row) => ({
      date: row.date,
      orders: Number(row.orders),
      gmv: Number(row.gmv),
    })),
    paymentMethods: paymentMethodRows.map((row) => ({
      method: row.method,
      orderCount: Number(row.orderCount),
    })),
  });
}));

app.get('/api/admin/reviews', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    category: z.enum(['restaurant', 'platform', 'food']).optional(),
    includeAverages: z.enum(['true', 'false']).default('true'),
  }), {
    page: req.query.page ?? 1,
    limit: req.query.limit ?? 25,
    ...(req.query.category ? { category: String(req.query.category) } : {}),
    includeAverages: req.query.includeAverages ?? 'true',
  });
  const offset = (input.page - 1) * input.limit;
  const categoryFilter = input.category ? ' WHERE category = ?' : '';
  const categoryValues = input.category ? [input.category] : [];

  const [[restaurantSummary]] = await pool.execute(
    'SELECT ROUND(AVG(rating), 2) AS averageRating, COUNT(*) AS reviewCount FROM restaurant_reviews',
  );
  const [[platformSummary]] = await pool.execute(
    'SELECT ROUND(AVG(rating), 2) AS averageRating, COUNT(*) AS reviewCount FROM platform_reviews',
  );
  const [[foodSummary]] = await pool.execute(
    'SELECT ROUND(AVG(rating), 2) AS averageRating, COUNT(*) AS reviewCount FROM food_reviews',
  );
  let restaurantAverages = [];
  let foodAverages = [];
  if (input.includeAverages === 'true') {
    [restaurantAverages] = await pool.execute(
      `SELECT rr.restaurant_id AS restaurantId, r.name AS restaurantName,
              ROUND(AVG(rr.rating), 2) AS averageRating, COUNT(*) AS reviewCount
       FROM restaurant_reviews rr
       JOIN restaurants r ON r.id = rr.restaurant_id
       GROUP BY rr.restaurant_id, r.name
       ORDER BY averageRating DESC, reviewCount DESC, restaurantName`,
    );
    [foodAverages] = await pool.execute(
      `SELECT MAX(fr.menu_item_id) AS menuItemId, fr.restaurant_id AS restaurantId,
              MAX(COALESCE(mi.name, fr.product_name)) AS itemName, MAX(r.name) AS restaurantName,
              ROUND(AVG(fr.rating), 2) AS averageRating, COUNT(*) AS reviewCount
       FROM food_reviews fr
       LEFT JOIN menu_items mi ON mi.id = fr.menu_item_id
       JOIN restaurants r ON r.id = fr.restaurant_id
       GROUP BY fr.restaurant_id,
                CASE WHEN fr.menu_item_id IS NULL THEN CONCAT('deleted:', fr.product_name) ELSE fr.menu_item_id END
       ORDER BY reviewCount DESC, itemName`,
    );
  }
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM (
       SELECT 'restaurant' AS category FROM restaurant_reviews
       UNION ALL SELECT 'platform' AS category FROM platform_reviews
       UNION ALL SELECT 'food' AS category FROM food_reviews
     ) review_categories${categoryFilter}`,
    categoryValues,
  );
  const [reviews] = await pool.execute(
    `SELECT * FROM (
       SELECT rr.id, rr.order_id AS orderId, 'restaurant' AS category, rr.rating, rr.feedback,
              rr.created_at AS createdAt, u.name AS customerName, u.email AS customerEmail,
              r.name AS restaurantName, NULL AS itemName
       FROM restaurant_reviews rr
       JOIN users u ON u.id = rr.customer_id
       JOIN restaurants r ON r.id = rr.restaurant_id
       UNION ALL
       SELECT pr.id, pr.order_id AS orderId, 'platform' AS category, pr.rating, pr.feedback,
              pr.created_at AS createdAt, u.name AS customerName, u.email AS customerEmail,
              r.name AS restaurantName, NULL AS itemName
       FROM platform_reviews pr
       JOIN users u ON u.id = pr.customer_id
       JOIN orders o ON o.id = pr.order_id
       JOIN restaurants r ON r.id = o.restaurant_id
       UNION ALL
       SELECT fr.id, fr.order_id AS orderId, 'food' AS category, fr.rating, fr.feedback,
              fr.created_at AS createdAt, u.name AS customerName, u.email AS customerEmail,
              r.name AS restaurantName, COALESCE(mi.name, fr.product_name) AS itemName
       FROM food_reviews fr
       JOIN users u ON u.id = fr.customer_id
       JOIN restaurants r ON r.id = fr.restaurant_id
       LEFT JOIN menu_items mi ON mi.id = fr.menu_item_id
     ) review_history${categoryFilter}
     ORDER BY createdAt DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...categoryValues, input.limit, offset],
  );

  const totalRestaurantReviews = Number(restaurantSummary.reviewCount);
  const totalPlatformReviews = Number(platformSummary.reviewCount);
  const totalFoodReviews = Number(foodSummary.reviewCount);
  res.json({
    summary: {
      averageRestaurantRating: Number(restaurantSummary.averageRating || 0),
      restaurantReviewCount: totalRestaurantReviews,
      averagePlatformRating: Number(platformSummary.averageRating || 0),
      platformReviewCount: totalPlatformReviews,
      averageFoodRating: Number(foodSummary.averageRating || 0),
      foodReviewCount: totalFoodReviews,
      totalReviews: totalRestaurantReviews + totalPlatformReviews + totalFoodReviews,
      restaurantAverages: restaurantAverages.map((entry) => ({
        ...entry,
        id: entry.restaurantId,
        averageRating: Number(entry.averageRating),
        reviewCount: Number(entry.reviewCount),
      })),
      foodAverages: foodAverages.map((entry) => ({
        ...entry,
        id: entry.menuItemId || `${entry.restaurantId}:${entry.itemName}`,
        averageRating: Number(entry.averageRating),
        reviewCount: Number(entry.reviewCount),
      })),
    },
    reviews: reviews.map((review) => ({
      ...review,
      rating: Number(review.rating),
      createdAt: new Date(review.createdAt).getTime(),
    })),
    total: Number(countRows[0].total),
    page: input.page,
    limit: input.limit,
  });
}));

app.get('/api/admin/users', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const query = String(req.query.q || '').trim();
  const role = req.query.role ? validate(z.enum(['customer', 'restaurant', 'admin']), String(req.query.role)) : null;
  const status = req.query.status ? validate(z.enum(['active', 'blocked']), String(req.query.status)) : null;
  const where = [];
  const values = [];
  if (query) {
    where.push('(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
    values.push(`%${query}%`, `%${query}%`, `%${query}%`);
  }
  if (role) {
    where.push('u.role = ?');
    values.push(role);
  }
  if (status) {
    where.push('u.status = ?');
    values.push(status);
  }
  const [users] = await pool.execute(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.wallet, u.created_at,
            COALESCE(order_summary.order_count, 0) AS orderCount,
            COALESCE(order_summary.spend, 0) AS spend
     FROM users u
     LEFT JOIN (
       SELECT user_id, COUNT(*) AS order_count, SUM(total) AS spend
       FROM orders
       WHERE status != 'cancelled'
       GROUP BY user_id
     ) order_summary ON order_summary.user_id = u.id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY u.created_at DESC LIMIT 200`,
    values,
  );
  res.json({ users });
}));

app.get('/api/admin/users/:userId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const [users] = await pool.execute(`SELECT ${userFields} FROM users WHERE id = ? LIMIT 1`, [req.params.userId]);
  const user = users[0];
  if (!user) throw fail(404, 'User not found');
  const [orders] = await pool.execute(
    `SELECT id, restaurant_id AS restaurantId, status, payment_status AS paymentStatus,
            payable, created_at AS createdAt
     FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
    [user.id],
  );
  const [restaurants] = user.role === 'restaurant'
    ? await pool.execute('SELECT id, name, status FROM restaurants WHERE owner_id = ? ORDER BY joined_at DESC', [user.id])
    : [[]];
  res.json({ user, orders, restaurants });
}));

app.patch('/api/admin/users/:userId/status', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const { status } = validate(z.object({ status: z.enum(['active', 'blocked']) }), req.body);
  if (req.params.userId === req.user.id && status === 'blocked') {
    throw fail(400, 'You cannot block your own admin account');
  }
  const [existing] = await pool.execute('SELECT id FROM users WHERE id = ? LIMIT 1', [req.params.userId]);
  if (!existing.length) throw fail(404, 'User not found');
  await pool.execute('UPDATE users SET status = ? WHERE id = ?', [status, req.params.userId]);
  await writeAudit(pool, req.user.id, `user.status.${status}`, req.params.userId);
  res.json({ ok: true, status });
}));

app.get('/api/admin/restaurants', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const query = String(req.query.q || '').trim();
  const status = req.query.status
    ? validate(z.enum(['pending', 'active', 'suspended']), String(req.query.status))
    : null;
  const where = [];
  const values = [];
  if (query) {
    where.push('(r.name LIKE ? OR r.cuisine LIKE ? OR r.city LIKE ? OR u.email LIKE ?)');
    values.push(`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`);
  }
  if (status) {
    where.push('r.status = ?');
    values.push(status);
  }
  const [restaurants] = await pool.execute(
    `SELECT r.id, r.owner_id AS ownerId, r.name, r.type, r.cuisine, r.area, r.city, r.rating,
            r.rating_count AS ratingCount, r.status, r.phone, r.address, r.settings, r.joined_at AS joinedAt,
            u.name AS ownerName, u.email AS ownerEmail
     FROM restaurants r JOIN users u ON u.id = r.owner_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY r.joined_at DESC LIMIT 200`,
    values,
  );
  res.json({ restaurants: restaurants.map((restaurant) => ({ ...restaurant, settings: json(restaurant.settings) })) });
}));

app.get('/api/admin/restaurants/:restaurantId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT r.*, u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone
     FROM restaurants r JOIN users u ON u.id = r.owner_id WHERE r.id = ? LIMIT 1`,
    [req.params.restaurantId],
  );
  const restaurant = rows[0];
  if (!restaurant) throw fail(404, 'Restaurant not found');
  const [menuItems] = await pool.execute(
    `SELECT id, name, category, price, emoji, description AS \`desc\`, veg, available, bestseller
     FROM menu_items WHERE restaurant_id = ? ORDER BY category, name`,
    [restaurant.id],
  );
  const [campaigns] = await pool.execute(
    `SELECT id, name, type, status, reach, redeemed, starts_at AS startsAt, ends_at AS endsAt
     FROM campaigns WHERE restaurant_id = ? ORDER BY created_at DESC`,
    [restaurant.id],
  );
  res.json({
    restaurant: {
      ...restaurant,
      owner: { id: restaurant.owner_id, name: restaurant.owner_name, email: restaurant.owner_email, phone: restaurant.owner_phone },
      settings: json(restaurant.settings),
      menuItems,
      campaigns,
    },
  });
}));

app.delete('/api/admin/restaurants/:restaurantId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [restaurants] = await connection.execute(
      'SELECT id, name FROM restaurants WHERE id = ? FOR UPDATE',
      [req.params.restaurantId],
    );
    const restaurant = restaurants[0];
    if (!restaurant) throw fail(404, 'Restaurant not found');

    const [orders] = await connection.execute(
      'SELECT COUNT(*) AS orderCount FROM orders WHERE restaurant_id = ?',
      [restaurant.id],
    );
    if (Number(orders[0].orderCount) > 0) {
      throw fail(409, 'This restaurant has order history and cannot be deleted. Suspend it instead.');
    }

    await connection.execute('DELETE FROM campaigns WHERE restaurant_id = ?', [restaurant.id]);
    await connection.execute('DELETE FROM menu_items WHERE restaurant_id = ?', [restaurant.id]);
    await connection.execute(
      'UPDATE coupons SET active = FALSE, restaurant_id = NULL WHERE restaurant_id = ?',
      [restaurant.id],
    );
    await writeAudit(connection, req.user.id, 'restaurant.delete', `${restaurant.name} (${restaurant.id})`);
    await connection.execute('DELETE FROM restaurants WHERE id = ?', [restaurant.id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(204).end();
}));

app.patch('/api/admin/restaurants/:restaurantId/status', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const { status } = validate(z.object({ status: z.enum(['pending', 'active', 'suspended']) }), req.body);
  const [existing] = await pool.execute('SELECT id FROM restaurants WHERE id = ? LIMIT 1', [req.params.restaurantId]);
  if (!existing.length) throw fail(404, 'Restaurant not found');
  await pool.execute('UPDATE restaurants SET status = ? WHERE id = ?', [status, req.params.restaurantId]);
  await writeAudit(pool, req.user.id, `restaurant.status.${status}`, req.params.restaurantId);
  res.json({ ok: true, status });
}));

app.get('/api/admin/audit', requireAuth, requireRole('admin'), asyncRoute(async (_req, res) => {
  const [logs] = await pool.execute(
    `SELECT a.id, a.actor_id AS actorId, u.name AS actorName, a.action, a.target, a.created_at AS createdAt
     FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
     ORDER BY a.created_at DESC LIMIT 200`,
  );
  res.json({ logs });
}));

app.get('/api/admin/coupons', requireAuth, requireRole('admin'), asyncRoute(async (_req, res) => {
  const [coupons] = await pool.execute(
    `SELECT c.id, c.code, c.title, c.restaurant_id AS restaurantId, c.user_id AS userId,
            c.visible_to_customers AS visibleToCustomers, c.target_audience AS targetAudience,
            c.max_total_uses AS maxTotalUses, c.max_uses_per_customer AS maxUsesPerCustomer,
            c.starts_at AS startsAt, c.applicable_categories AS applicableCategories,
            c.applicable_products AS applicableProductIds,
            c.discount_type AS discountType, c.value, c.min_order AS minOrder,
            c.max_discount AS maxDiscount, c.expires_at AS expiresAt, c.active,
            (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id) AS usageCount
     FROM coupons c ORDER BY c.created_at DESC LIMIT 200`,
  );
  if (!coupons.length) return res.json({ coupons: [] });
  const marks = coupons.map(() => '?').join(',');
  const couponIds = coupons.map((coupon) => coupon.id);
  const [customers] = await pool.execute(
    `SELECT cc.coupon_id AS couponId, u.id, u.name, u.email, u.phone
     FROM coupon_customers cc JOIN users u ON u.id = cc.user_id
     WHERE cc.coupon_id IN (${marks}) ORDER BY u.name`,
    couponIds,
  );
  const [restaurants] = await pool.execute(
    `SELECT coupon_id AS couponId, restaurant_id AS restaurantId
     FROM coupon_restaurants WHERE coupon_id IN (${marks})`,
    couponIds,
  );
  const customersByCoupon = new Map();
  for (const customer of customers) {
    const assigned = customersByCoupon.get(customer.couponId) || [];
    assigned.push({ id: customer.id, name: customer.name, email: customer.email, phone: customer.phone });
    customersByCoupon.set(customer.couponId, assigned);
  }
  const restaurantsByCoupon = new Map();
  for (const restaurant of restaurants) {
    const assigned = restaurantsByCoupon.get(restaurant.couponId) || [];
    assigned.push(restaurant.restaurantId);
    restaurantsByCoupon.set(restaurant.couponId, assigned);
  }
  res.json({
    coupons: coupons.map((coupon) => ({
      ...coupon,
      applicableCategories: jsonArray(coupon.applicableCategories),
      applicableProductIds: jsonArray(coupon.applicableProductIds),
      customerIds: customersByCoupon.get(coupon.id)?.map((customer) => customer.id)
        || (coupon.userId ? [coupon.userId] : []),
      assignedCustomers: customersByCoupon.get(coupon.id)
        || (coupon.userId ? [{ id: coupon.userId, name: 'Assigned customer', email: '', phone: '' }] : []),
      restaurantIds: restaurantsByCoupon.get(coupon.id)
        || (coupon.restaurantId ? [coupon.restaurantId] : []),
    })),
  });
}));

app.get('/api/admin/coupon-options', requireAuth, requireRole('admin'), asyncRoute(async (_req, res) => {
  const [[restaurants], [products]] = await Promise.all([
    pool.execute(
      `SELECT id, name FROM restaurants WHERE status = 'active' ORDER BY name`,
    ),
    pool.execute(
      `SELECT mi.id, mi.restaurant_id AS restaurantId, mi.name, mi.category
       FROM menu_items mi JOIN restaurants r ON r.id = mi.restaurant_id
       WHERE r.status = 'active' ORDER BY r.name, mi.category, mi.name`,
    ),
  ]);
  res.json({ restaurants, products });
}));

app.get('/api/admin/coupon-customers', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const query = String(req.query.q || '').trim();
  const values = [];
  let where = "WHERE role = 'customer' AND status = 'active'";
  if (query) {
    where += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
    values.push(`%${query}%`, `%${query}%`, `%${query}%`);
  }
  const [customers] = await pool.execute(
    `SELECT id, name, email, phone FROM users ${where} ORDER BY name LIMIT 50`,
    values,
  );
  res.json({ customers });
}));

app.post('/api/admin/coupons', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(couponInputSchema, req.body);
  const assignments = await validateCouponAssignments(input);
  const couponId = id();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO coupons
       (id, code, title, restaurant_id, user_id, visible_to_customers, target_audience,
        max_total_uses, max_uses_per_customer, starts_at, discount_type, value, min_order,
        max_discount, applicable_categories, applicable_products, expires_at, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [couponId, input.code.toUpperCase(), input.title, input.restaurantId || null,
        assignments.customerIds.length === 1 ? assignments.customerIds[0] : null,
        input.visibleToCustomers, assignments.targetAudience, input.maxTotalUses,
        input.maxUsesPerCustomer, input.startsAt ? new Date(input.startsAt) : null,
        input.discountType, input.value, input.minOrder, input.maxDiscount,
        input.applicableCategories.length ? JSON.stringify(input.applicableCategories) : null,
        input.applicableProductIds.length ? JSON.stringify(input.applicableProductIds) : null,
        input.expiresAt ? new Date(input.expiresAt) : null, input.active],
    );
    for (const userId of assignments.customerIds) {
      await connection.execute('INSERT INTO coupon_customers (coupon_id, user_id) VALUES (?, ?)', [couponId, userId]);
    }
    for (const restaurantId of assignments.restaurantIds) {
      await connection.execute('INSERT INTO coupon_restaurants (coupon_id, restaurant_id) VALUES (?, ?)', [couponId, restaurantId]);
    }
    await writeAudit(connection, req.user.id, 'coupon.create', couponId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({ coupon: { id: couponId, ...input, ...assignments, code: input.code.toUpperCase() } });
}));

app.patch('/api/admin/coupons/:couponId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(couponInputSchema, req.body);
  const assignments = await validateCouponAssignments(input);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `UPDATE coupons SET
         code = ?, title = ?, restaurant_id = ?, user_id = ?, visible_to_customers = ?,
         target_audience = ?, max_total_uses = ?, max_uses_per_customer = ?, starts_at = ?,
         discount_type = ?, value = ?, min_order = ?, max_discount = ?, applicable_categories = ?,
         applicable_products = ?, expires_at = ?, active = ?
       WHERE id = ?`,
      [input.code.toUpperCase(), input.title, input.restaurantId || null,
        assignments.customerIds.length === 1 ? assignments.customerIds[0] : null,
        input.visibleToCustomers, assignments.targetAudience, input.maxTotalUses,
        input.maxUsesPerCustomer, input.startsAt ? new Date(input.startsAt) : null,
        input.discountType, input.value, input.minOrder, input.maxDiscount,
        input.applicableCategories.length ? JSON.stringify(input.applicableCategories) : null,
        input.applicableProductIds.length ? JSON.stringify(input.applicableProductIds) : null,
        input.expiresAt ? new Date(input.expiresAt) : null, input.active, req.params.couponId],
    );
    if (!result.affectedRows) {
      const [existing] = await connection.execute('SELECT id FROM coupons WHERE id = ? LIMIT 1', [req.params.couponId]);
      if (!existing.length) throw fail(404, 'Coupon not found');
    }
    await connection.execute('DELETE FROM coupon_customers WHERE coupon_id = ?', [req.params.couponId]);
    await connection.execute('DELETE FROM coupon_restaurants WHERE coupon_id = ?', [req.params.couponId]);
    for (const userId of assignments.customerIds) {
      await connection.execute('INSERT INTO coupon_customers (coupon_id, user_id) VALUES (?, ?)', [req.params.couponId, userId]);
    }
    for (const restaurantId of assignments.restaurantIds) {
      await connection.execute('INSERT INTO coupon_restaurants (coupon_id, restaurant_id) VALUES (?, ?)', [req.params.couponId, restaurantId]);
    }
    await writeAudit(connection, req.user.id, 'coupon.update', req.params.couponId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ ok: true });
}));

app.delete('/api/admin/coupons/:couponId', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const [result] = await pool.execute(
    'UPDATE coupons SET active = 0, visible_to_customers = 0 WHERE id = ?',
    [req.params.couponId],
  );
  if (!result.affectedRows) {
    const [existing] = await pool.execute('SELECT id FROM coupons WHERE id = ? LIMIT 1', [req.params.couponId]);
    if (!existing.length) throw fail(404, 'Coupon not found');
  }
  await writeAudit(pool, req.user.id, 'coupon.delete', req.params.couponId);
  res.json({ ok: true });
}));

app.get('/api/admin/settings', requireAuth, requireRole('admin'), asyncRoute(async (_req, res) => {
  const [rows] = await pool.execute("SELECT settings FROM platform_settings WHERE id = 'main'");
  res.json({ settings: rows[0] ? json(rows[0].settings) : {} });
}));

app.patch('/api/admin/settings', requireAuth, requireRole('admin'), asyncRoute(async (req, res) => {
  const input = validate(z.object({
    commissionPct: z.number().min(0).max(100).optional(),
    platformFee: z.number().nonnegative().optional(),
    coinValue: z.number().positive().optional(),
    onlineCashbackPct: z.number().min(0).max(100).optional(),
    onlineCashbackCap: z.number().nonnegative().optional(),
    welcomeWallet: z.number().nonnegative().optional(),
    tiers: z.array(z.object({
      name: z.string().trim().min(1).max(40),
      minVisits: z.number().int().nonnegative(),
      multiplier: z.number().positive(),
    })).max(10).optional(),
  }).strict().refine((value) => Object.keys(value).length > 0, 'At least one setting is required'), req.body);
  const connection = await pool.getConnection();
  let settings;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT settings FROM platform_settings WHERE id = 'main' FOR UPDATE");
    if (!rows.length) throw fail(503, 'Platform settings are not initialized');
    settings = { ...json(rows[0].settings), ...input };
    await connection.execute("UPDATE platform_settings SET settings = ? WHERE id = 'main'", [JSON.stringify(settings)]);
    await writeAudit(connection, req.user.id, 'platform.settings.update', 'main');
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ settings });
}));

app.use((req, _res, next) => next(fail(404, `Route not found: ${req.method} ${req.path}`)));
app.use((error, _req, res, _next) => {
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A record with these details already exists' });
  if (error.code === 'ER_NO_SUCH_TABLE') {
    console.error('Database schema is missing:', error.message);
    return res.status(503).json({ error: 'Database schema is missing. Run database/schema.sql.' });
  }
  if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED', 'HANDSHAKE_SSL_ERROR'].includes(error.code)) {
    console.error('Database connection failed:', error.message);
    return res.status(503).json({ error: 'Database connection failed. Check MySQL credentials, TLS settings and server availability.' });
  }
  const status = Number(error.status || 500);
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : error.message, ...(error.details ? { details: error.details } : {}) });
});

app.listen(port, () => {
  console.log(`Repeato API listening on http://localhost:${port}`);
  const processRefunds = () => processPendingWalletRefunds().catch((error) => {
    console.error('Unable to process pending wallet refunds:', error);
  });
  processRefunds();
  const refundWorker = setInterval(processRefunds, 5000);
  refundWorker.unref();
});
