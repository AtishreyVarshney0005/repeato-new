// ─────────────────────────────────────────────────────────────────────────────
// Public catalog examples and platform defaults. Account-specific data is loaded
// from the authenticated API and is never seeded into the browser store.
// ─────────────────────────────────────────────────────────────────────────────

export const PLATFORM_DEFAULTS = {
  commissionPct: 8,          // Repeato's cut of each order (restaurant payout view)
  platformFee: 5,            // ₹ per online order, paid by customer
  coinValue: 1,              // 1 restaurant coin = ₹1 at that restaurant
  onlineCashbackPct: 5,      // wallet cashback for prepaid online payments
  onlineCashbackCap: 50,
  welcomeWallet: 100,        // ₹ credited to new customers
  tiers: [
    { name: 'Bronze', minVisits: 0, multiplier: 1 },
    { name: 'Silver', minVisits: 3, multiplier: 1.25 },
    { name: 'Gold', minVisits: 10, multiplier: 1.5 },
  ],
};

export const restaurants = [];
export const menuItems = [];

export const users = [];
export const orders = [];
export const loyalty = {};
export const coupons = [];
export const campaigns = [];
export const notifications = [];
export const auditLogs = [];

export const seed = () => ({
  version: 4,
  platform: { ...PLATFORM_DEFAULTS },
  restaurants: structuredClone(restaurants),
  menuItems: structuredClone(menuItems),
  users: [],
  orders: [],
  restaurantCustomers: [],
  loyalty: {},
  coupons: [],
  campaigns: [],
  notifications: [],
  auditLogs: [],
});
