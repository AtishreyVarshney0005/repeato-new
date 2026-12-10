// ─────────────────────────────────────────────────────────────────────────────
// Dummy data for the front-end prototype.
// Everything here would come from the backend API in production.
// NOTE: demo passwords live here ONLY because there is no backend. A real
// implementation must never ship credentials to the client.
// ─────────────────────────────────────────────────────────────────────────────

// Small seeded PRNG so the generated history is the same on every load
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => Math.floor(rand() * (b - a + 1)) + a;

const DAY = 86400000;
const NOW = Date.now();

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

const defaultSettings = (o = {}) => ({
  gstRate: 5,
  gstin: '',
  fssai: '',
  dineIn: { serviceChargePct: 5, tables: 12 },
  online: { priceMarkupPct: 10, packagingFee: 20, deliveryFee: 40, freeDeliveryAbove: 499, minOrder: 149, radiusKm: 6 },
  modes: { dineIn: true, delivery: true, takeaway: true },
  loyalty: { coinsPer100: 5, maxRedeemPct: 20, stampTarget: 5, stampReward: 'Free beverage (up to ₹200)', stampRewardValue: 200 },
  ...o,
});

export const restaurants = [
  {
    id: 'r1', name: 'The Brew House', type: 'Cafe', cuisine: 'Coffee · Bakes · Breakfast', area: 'Indiranagar', city: 'Bengaluru',
    rating: 4.6, ratingCount: 1284, emoji: '☕', cover: 'from-amber-200 via-orange-200 to-orange-400', costForTwo: 600, eta: '25–30 min',
    status: 'active', ownerId: 'u-own1', phone: '+91 98450 11223', address: '12, 100 Feet Rd, Indiranagar', joinedAt: NOW - 220 * DAY,
    settings: defaultSettings({ gstin: '29ABCDE1234F1Z5', fssai: '11223344556677', loyalty: { coinsPer100: 6, maxRedeemPct: 25, stampTarget: 5, stampReward: 'Free Cappuccino', stampRewardValue: 220 } }),
  },
  {
    id: 'r2', name: 'Spice Route Kitchen', type: 'Restaurant', cuisine: 'North Indian · Biryani · Tandoor', area: 'Koramangala', city: 'Bengaluru',
    rating: 4.4, ratingCount: 3021, emoji: '🍛', cover: 'from-red-200 via-orange-300 to-amber-400', costForTwo: 900, eta: '35–40 min',
    status: 'active', ownerId: 'u-own2', phone: '+91 98450 22334', address: '80 Feet Rd, Koramangala 4th Block', joinedAt: NOW - 180 * DAY,
    settings: defaultSettings({ gstin: '29FGHIJ5678K1Z2', fssai: '22334455667788', dineIn: { serviceChargePct: 7.5, tables: 24 }, online: { priceMarkupPct: 12, packagingFee: 30, deliveryFee: 45, freeDeliveryAbove: 699, minOrder: 199, radiusKm: 7 } }),
  },
  {
    id: 'r3', name: 'Matcha & Muffins', type: 'Cafe', cuisine: 'Tea · Desserts · Healthy', area: 'HSR Layout', city: 'Bengaluru',
    rating: 4.7, ratingCount: 642, emoji: '🍵', cover: 'from-lime-200 via-emerald-200 to-teal-300', costForTwo: 500, eta: '20–25 min',
    status: 'active', ownerId: 'u-own3', phone: '+91 98450 33445', address: '27th Main, HSR Sector 2', joinedAt: NOW - 120 * DAY,
    settings: defaultSettings({ gstin: '29KLMNO9012P1Z8', fssai: '33445566778899', loyalty: { coinsPer100: 8, maxRedeemPct: 30, stampTarget: 6, stampReward: 'Free Matcha Latte', stampRewardValue: 240 } }),
  },
  {
    id: 'r4', name: 'Slice of Napoli', type: 'Restaurant', cuisine: 'Pizza · Pasta · Italian', area: 'Whitefield', city: 'Bengaluru',
    rating: 4.3, ratingCount: 1876, emoji: '🍕', cover: 'from-rose-200 via-red-200 to-orange-300', costForTwo: 1100, eta: '30–35 min',
    status: 'active', ownerId: 'u-own4', phone: '+91 98450 44556', address: 'ITPL Main Rd, Whitefield', joinedAt: NOW - 90 * DAY,
    settings: defaultSettings({ gstin: '29PQRST3456U1Z1', fssai: '44556677889900', online: { priceMarkupPct: 8, packagingFee: 25, deliveryFee: 50, freeDeliveryAbove: 799, minOrder: 249, radiusKm: 8 } }),
  },
  {
    id: 'r5', name: 'Dosa Junction', type: 'Restaurant', cuisine: 'South Indian · Filter Coffee', area: 'Jayanagar', city: 'Bengaluru',
    rating: 4.5, ratingCount: 4210, emoji: '🥞', cover: 'from-yellow-200 via-amber-200 to-orange-300', costForTwo: 350, eta: '20–25 min',
    status: 'active', ownerId: 'u-own5', phone: '+91 98450 55667', address: '11th Main, Jayanagar 4th Block', joinedAt: NOW - 300 * DAY,
    settings: defaultSettings({ gstin: '29UVWXY7890Z1Z4', fssai: '55667788990011', dineIn: { serviceChargePct: 0, tables: 30 }, online: { priceMarkupPct: 10, packagingFee: 15, deliveryFee: 30, freeDeliveryAbove: 299, minOrder: 99, radiusKm: 5 } }),
  },
  {
    id: 'r6', name: 'Cold Press Co.', type: 'Cafe', cuisine: 'Juices · Smoothies · Bowls', area: 'MG Road', city: 'Bengaluru',
    rating: 4.2, ratingCount: 210, emoji: '🥤', cover: 'from-pink-200 via-fuchsia-200 to-violet-300', costForTwo: 450, eta: '20 min',
    status: 'pending', ownerId: 'u-own6', phone: '+91 98450 66778', address: 'Church St, MG Road', joinedAt: NOW - 3 * DAY,
    settings: defaultSettings({ gstin: '29ZABCD1111E1Z9', fssai: '66778899001122' }),
  },
];

const m = (restaurantId, id, name, category, price, emoji, desc, extra = {}) => ({
  id: `${restaurantId}-${id}`, restaurantId, name, category, price, emoji, desc, veg: true, available: true, bestseller: false, ...extra,
});

export const menuItems = [
  // The Brew House
  m('r1', 'm1', 'Cappuccino', 'Coffee', 220, '☕', 'Double shot espresso, velvety steamed milk.', { bestseller: true }),
  m('r1', 'm2', 'Cold Brew', 'Coffee', 240, '🧊', '18-hour steeped single-origin cold brew.'),
  m('r1', 'm3', 'Hazelnut Latte', 'Coffee', 260, '🥛', 'Espresso, milk and house hazelnut syrup.'),
  m('r1', 'm4', 'Iced Lemon Tea', 'Soft Drinks', 160, '🍋', 'Fresh brewed tea, lemon and mint.'),
  m('r1', 'm5', 'Sparkling Orange', 'Soft Drinks', 150, '🍊', 'Orange juice with soda and a pinch of salt.'),
  m('r1', 'm6', 'Avocado Toast', 'All Day Dining', 320, '🥑', 'Sourdough, smashed avocado, chilli flakes.', { bestseller: true }),
  m('r1', 'm7', 'Chicken Club Sandwich', 'All Day Dining', 360, '🥪', 'Grilled chicken, egg, lettuce, triple-decker.', { veg: false }),
  m('r1', 'm8', 'Butter Croissant', 'Bakes', 140, '🥐', 'Flaky all-butter croissant, baked every morning.'),
  m('r1', 'm9', 'Chocolate Brownie', 'Bakes', 180, '🍫', 'Fudgy dark chocolate brownie.'),
  // Spice Route
  m('r2', 'm1', 'Hyderabadi Chicken Biryani', 'Biryani', 380, '🍗', 'Dum-cooked basmati with tender chicken.', { veg: false, bestseller: true }),
  m('r2', 'm2', 'Paneer Tikka', 'Starters', 290, '🧀', 'Char-grilled cottage cheese, mint chutney.'),
  m('r2', 'm3', 'Butter Chicken', 'Mains', 360, '🍛', 'Creamy tomato gravy, smoked chicken.', { veg: false, bestseller: true }),
  m('r2', 'm4', 'Dal Makhani', 'Mains', 260, '🥘', 'Black lentils slow-cooked overnight.'),
  m('r2', 'm5', 'Garlic Naan', 'Breads', 70, '🫓', 'Tandoor-baked, brushed with garlic butter.'),
  m('r2', 'm6', 'Sweet Lassi', 'Beverages', 110, '🥛', 'Thick Punjabi-style yoghurt drink.'),
  m('r2', 'm7', 'Masala Coke', 'Beverages', 90, '🥤', 'Coke with chaat masala and lime.'),
  m('r2', 'm8', 'Gulab Jamun', 'Desserts', 120, '🍮', 'Two warm jamuns in cardamom syrup.'),
  // Matcha & Muffins
  m('r3', 'm1', 'Ceremonial Matcha Latte', 'Tea', 240, '🍵', 'Uji matcha whisked with oat milk.', { bestseller: true }),
  m('r3', 'm2', 'Masala Chai', 'Tea', 120, '🫖', 'Assam tea with house spice blend.'),
  m('r3', 'm3', 'Blueberry Muffin', 'Desserts', 160, '🧁', 'Loaded with real blueberries.'),
  m('r3', 'm4', 'Matcha Cheesecake', 'Desserts', 280, '🍰', 'Baked Japanese-style cheesecake.', { bestseller: true }),
  m('r3', 'm5', 'Quinoa Power Bowl', 'Healthy', 340, '🥗', 'Quinoa, roasted veg, tahini dressing.'),
  m('r3', 'm6', 'Kombucha', 'Soft Drinks', 190, '🍾', 'Small-batch ginger kombucha.'),
  // Napoli
  m('r4', 'm1', 'Margherita Pizza', 'Pizza', 420, '🍕', 'San Marzano tomato, fior di latte, basil.', { bestseller: true }),
  m('r4', 'm2', 'Pepperoni Pizza', 'Pizza', 520, '🍕', 'Spicy pepperoni, mozzarella.', { veg: false }),
  m('r4', 'm3', 'Penne Arrabbiata', 'Pasta', 380, '🍝', 'Fiery tomato and garlic sauce.'),
  m('r4', 'm4', 'Garlic Bread', 'Sides', 180, '🥖', 'With cheese and herbs.'),
  m('r4', 'm5', 'Tiramisu', 'Desserts', 290, '🍮', 'Mascarpone, espresso, cocoa.', { bestseller: true }),
  m('r4', 'm6', 'Italian Soda', 'Soft Drinks', 160, '🫧', 'Raspberry sparkling soda.'),
  // Dosa Junction
  m('r5', 'm1', 'Masala Dosa', 'Dosa', 110, '🥞', 'Crisp dosa, potato palya, chutneys.', { bestseller: true }),
  m('r5', 'm2', 'Ghee Podi Idli', 'Idli & Vada', 90, '🍚', 'Mini idlis tossed in ghee and podi.'),
  m('r5', 'm3', 'Medu Vada', 'Idli & Vada', 70, '🍩', 'Two crispy lentil vadas.'),
  m('r5', 'm4', 'Filter Coffee', 'Coffee', 45, '☕', 'Classic Kumbakonam degree coffee.', { bestseller: true }),
  m('r5', 'm5', 'Rava Kesari', 'Sweets', 60, '🍯', 'Semolina, ghee, saffron.'),
  m('r5', 'm6', 'Badam Milk', 'Beverages', 80, '🥛', 'Chilled almond saffron milk.'),
  // Cold Press
  m('r6', 'm1', 'Green Detox Juice', 'Juices', 210, '🥬', 'Spinach, apple, cucumber, ginger.'),
  m('r6', 'm2', 'Acai Bowl', 'Bowls', 390, '🫐', 'Acai, granola, banana, berries.'),
  m('r6', 'm3', 'Mango Smoothie', 'Smoothies', 230, '🥭', 'Alphonso mango, yoghurt.'),
];

const firstNames = ['Anjali', 'Rahul', 'Priya', 'Amit', 'Sneha', 'Karthik', 'Divya', 'Arjun', 'Meera', 'Rohan', 'Kavya', 'Vikram', 'Neha', 'Siddharth', 'Ishita'];
const lastNames = ['Sharma', 'Kumar', 'Nair', 'Singh', 'Reddy', 'Iyer', 'Menon', 'Patel', 'Rao', 'Gupta', 'Das', 'Joshi'];

export const users = [
  {
    id: 'u-cust1', role: 'customer', name: 'Brunda V', email: 'brunda@repeato.app', phone: '+91 90000 00001', password: 'demo123',
    status: 'active', joinedAt: NOW - 140 * DAY, wallet: 240, myRestaurants: ['r1', 'r2', 'r3', 'r5'], onboarded: true,
    addresses: [{ id: 'a1', label: 'Home', line: 'Flat 402, Prestige Shantiniketan, Whitefield' }, { id: 'a2', label: 'Work', line: 'Embassy Tech Village, Outer Ring Rd' }],
    passkey: true, lastLoginAt: NOW - 1 * DAY,
  },
  { id: 'u-own1', role: 'restaurant', name: 'Arvind Rao', email: 'owner@brewhouse.in', phone: '+91 98450 11223', password: 'demo123', status: 'active', joinedAt: NOW - 220 * DAY, restaurantId: 'r1' },
  { id: 'u-own2', role: 'restaurant', name: 'Harpreet Kaur', email: 'owner@spiceroute.in', phone: '+91 98450 22334', password: 'demo123', status: 'active', joinedAt: NOW - 180 * DAY, restaurantId: 'r2' },
  { id: 'u-own3', role: 'restaurant', name: 'Yuki Fernandes', email: 'owner@matcha.in', phone: '+91 98450 33445', password: 'demo123', status: 'active', joinedAt: NOW - 120 * DAY, restaurantId: 'r3' },
  { id: 'u-own4', role: 'restaurant', name: 'Marco D\'Souza', email: 'owner@napoli.in', phone: '+91 98450 44556', password: 'demo123', status: 'active', joinedAt: NOW - 90 * DAY, restaurantId: 'r4' },
  { id: 'u-own5', role: 'restaurant', name: 'Lakshmi Narayan', email: 'owner@dosajunction.in', phone: '+91 98450 55667', password: 'demo123', status: 'active', joinedAt: NOW - 300 * DAY, restaurantId: 'r5' },
  { id: 'u-own6', role: 'restaurant', name: 'Tanya Mehra', email: 'owner@coldpress.in', phone: '+91 98450 66778', password: 'demo123', status: 'active', joinedAt: NOW - 3 * DAY, restaurantId: 'r6' },
  { id: 'u-admin', role: 'admin', name: 'Repeato Admin', email: 'admin@repeato.app', phone: '+91 90000 99999', password: 'demo123', status: 'active', joinedAt: NOW - 400 * DAY },
];

// Generated customers
for (let i = 0; i < 18; i++) {
  const fn = firstNames[i % firstNames.length];
  const ln = pick(lastNames);
  const visited = ['r1', 'r2', 'r3', 'r4', 'r5'].filter(() => rand() > 0.45);
  users.push({
    id: `u-c${i + 2}`, role: 'customer', name: `${fn} ${ln}`, email: `${fn.toLowerCase()}.${ln.toLowerCase()}@mail.com`,
    phone: `+91 9${between(100000000, 999999999)}`, password: 'demo123', status: i === 7 ? 'blocked' : 'active',
    joinedAt: NOW - between(5, 200) * DAY, wallet: between(0, 300), myRestaurants: visited.length ? visited : ['r1'], onboarded: true,
    addresses: [{ id: 'a1', label: 'Home', line: `${between(1, 300)}, ${pick(['HSR Layout', 'BTM', 'Indiranagar', 'Jayanagar', 'Whitefield'])}` }],
  });
}

// Generate order history
const STATUSES_DONE = ['completed', 'completed', 'completed', 'completed', 'cancelled'];
const MODES = ['dine-in', 'delivery', 'takeaway', 'delivery', 'dine-in'];
const PAY = ['upi', 'card', 'cash', 'upi', 'wallet', 'netbanking'];

export const orders = [];
let orderSeq = 1001;
const activeRestaurants = restaurants.filter((r) => r.status === 'active');
users.filter((u) => u.role === 'customer').forEach((u) => {
  const n = u.id === 'u-cust1' ? 14 : between(2, 9);
  for (let k = 0; k < n; k++) {
    const r = u.id === 'u-cust1' ? pick(activeRestaurants.filter((x) => u.myRestaurants.includes(x.id))) : pick(activeRestaurants);
    const mi = menuItems.filter((x) => x.restaurantId === r.id);
    const lines = Array.from({ length: between(1, 3) }, () => pick(mi)).reduce((acc, it) => {
      const ex = acc.find((a) => a.itemId === it.id);
      if (ex) ex.qty += 1; else acc.push({ itemId: it.id, name: it.name, emoji: it.emoji, qty: between(1, 2), price: it.price, veg: it.veg });
      return acc;
    }, []);
    const mode = pick(MODES);
    const s = r.settings;
    const markup = mode === 'dine-in' ? 0 : s.online.priceMarkupPct;
    lines.forEach((l) => { l.price = Math.round(l.price * (1 + markup / 100)); });
    const itemTotal = lines.reduce((a, l) => a + l.qty * l.price, 0);
    const service = mode === 'dine-in' ? +(itemTotal * s.dineIn.serviceChargePct / 100).toFixed(2) : 0;
    const packaging = mode === 'dine-in' ? 0 : s.online.packagingFee;
    const delivery = mode === 'delivery' && itemTotal < s.online.freeDeliveryAbove ? s.online.deliveryFee : 0;
    const gst = +((itemTotal + service + packaging) * s.gstRate / 100).toFixed(2);
    const platformFee = mode === 'dine-in' ? 0 : PLATFORM_DEFAULTS.platformFee;
    const total = +(itemTotal + service + packaging + delivery + gst + platformFee).toFixed(2);
    const daysAgo = u.id === 'u-cust1' ? k * 6 + between(1, 4) : between(1, 175);
    const status = pick(STATUSES_DONE);
    const coins = status === 'completed' ? Math.floor(itemTotal / 100) * s.loyalty.coinsPer100 : 0;
    orders.push({
      id: `RP${orderSeq++}`, userId: u.id, restaurantId: r.id, items: lines, mode,
      table: mode === 'dine-in' ? String(between(1, s.dineIn.tables)) : null,
      address: mode === 'delivery' ? u.addresses?.[0]?.line : null,
      bill: { itemTotal, couponDiscount: 0, serviceCharge: service, packaging, delivery, gst, gstRate: s.gstRate, platformFee, coinsRedeemed: 0, walletUsed: 0, total, payable: total },
      payment: { method: pick(PAY), status: status === 'cancelled' ? 'refunded' : 'paid', txnId: `TXN${between(10000000, 99999999)}` },
      status, createdAt: NOW - daysAgo * DAY - between(0, 12) * 3600000,
      rewards: { coins, cashback: 0, coupon: null, stamp: status === 'completed' },
      rating: status === 'completed' && rand() > 0.5 ? between(3, 5) : null,
    });
  }
});

// A few live orders so the restaurant board isn't empty
const liveDefs = [
  ['u-c3', 'r1', 'placed', 'delivery'], ['u-c4', 'r1', 'preparing', 'dine-in'], ['u-c5', 'r1', 'accepted', 'takeaway'],
  ['u-c6', 'r1', 'ready', 'delivery'], ['u-c7', 'r2', 'placed', 'dine-in'], ['u-c8', 'r2', 'preparing', 'delivery'],
  ['u-cust1', 'r3', 'out_for_delivery', 'delivery'],
];
liveDefs.forEach(([uid, rid, status, mode], i) => {
  const r = restaurants.find((x) => x.id === rid);
  const mi = menuItems.filter((x) => x.restaurantId === rid);
  const it1 = mi[i % mi.length]; const it2 = mi[(i + 2) % mi.length];
  const markup = mode === 'dine-in' ? 0 : r.settings.online.priceMarkupPct;
  const items = [it1, it2].map((it) => ({ itemId: it.id, name: it.name, emoji: it.emoji, qty: 1, price: Math.round(it.price * (1 + markup / 100)), veg: it.veg }));
  const itemTotal = items.reduce((a, l) => a + l.price, 0);
  const gst = +(itemTotal * r.settings.gstRate / 100).toFixed(2);
  const total = +(itemTotal + gst).toFixed(2);
  orders.push({
    id: `RP${orderSeq++}`, userId: uid, restaurantId: rid, items, mode, table: mode === 'dine-in' ? String(3 + i) : null,
    address: mode === 'delivery' ? 'HSR Layout, Sector 2' : null,
    bill: { itemTotal, couponDiscount: 0, serviceCharge: 0, packaging: 0, delivery: 0, gst, gstRate: r.settings.gstRate, platformFee: 0, coinsRedeemed: 0, walletUsed: 0, total, payable: total },
    payment: { method: i % 2 ? 'cash' : 'upi', status: i % 2 ? 'pending' : 'paid', txnId: `TXN${between(10000000, 99999999)}` },
    status, createdAt: NOW - (i + 1) * 7 * 60000, rewards: { coins: Math.floor(itemTotal / 100) * 5, cashback: 0, coupon: null, stamp: true },
  });
});
orders.sort((a, b) => b.createdAt - a.createdAt);

// Loyalty ledger per user × restaurant, derived from history
export const loyalty = {};
orders.forEach((o) => {
  if (o.status !== 'completed') return;
  const key = `${o.userId}:${o.restaurantId}`;
  const r = restaurants.find((x) => x.id === o.restaurantId);
  loyalty[key] = loyalty[key] || { userId: o.userId, restaurantId: o.restaurantId, coins: 0, visits: 0, stamps: 0, lifetimeSpend: 0, lastVisit: 0 };
  const L = loyalty[key];
  L.coins += o.rewards.coins; L.visits += 1; L.lifetimeSpend += o.bill.total;
  L.stamps = (L.stamps + 1) % r.settings.loyalty.stampTarget;
  L.lastVisit = Math.max(L.lastVisit, o.createdAt);
});

export const coupons = [
  { id: 'cp1', code: 'WELCOME50', title: '₹50 off your first order', restaurantId: null, type: 'flat', value: 50, minOrder: 199, maxDiscount: 50, expiresAt: NOW + 60 * DAY, userId: null, usedBy: [], active: true },
  { id: 'cp2', code: 'BREW20', title: '20% off at The Brew House', restaurantId: 'r1', type: 'percent', value: 20, minOrder: 300, maxDiscount: 120, expiresAt: NOW + 20 * DAY, userId: null, usedBy: [], active: true },
  { id: 'cp3', code: 'BIRYANI100', title: '₹100 off on ₹599+', restaurantId: 'r2', type: 'flat', value: 100, minOrder: 599, maxDiscount: 100, expiresAt: NOW + 12 * DAY, userId: null, usedBy: [], active: true },
  { id: 'cp4', code: 'MATCHALOVE', title: '15% off for regulars', restaurantId: 'r3', type: 'percent', value: 15, minOrder: 250, maxDiscount: 90, expiresAt: NOW + 30 * DAY, userId: null, usedBy: [], active: true },
  { id: 'cp5', code: 'BACK4MORE', title: 'Comeback reward: ₹75 off', restaurantId: 'r1', type: 'flat', value: 75, minOrder: 250, maxDiscount: 75, expiresAt: NOW + 7 * DAY, userId: 'u-cust1', usedBy: [], active: true },
  { id: 'cp6', code: 'DOSA2X', title: 'Flat 10% off all day', restaurantId: 'r5', type: 'percent', value: 10, minOrder: 150, maxDiscount: 60, expiresAt: NOW + 45 * DAY, userId: null, usedBy: [], active: true },
];

export const campaigns = [
  { id: 'cm1', restaurantId: 'r1', name: 'Summer Special Offer', type: 'offer', description: '20% off on orders above ₹300', couponCode: 'BREW20', audience: 'all', startAt: NOW - 10 * DAY, endAt: NOW + 20 * DAY, status: 'active', reach: 12500, redeemed: 4000, emoji: '🌞' },
  { id: 'cm2', restaurantId: 'r1', name: 'Refer & Earn', type: 'referral', description: 'Both get 50 coins when a friend orders', couponCode: null, audience: 'all', startAt: NOW - 40 * DAY, endAt: NOW + 30 * DAY, status: 'active', reach: 8700, redeemed: 2436, emoji: '🤝' },
  { id: 'cm3', restaurantId: 'r1', name: 'Birthday Rewards', type: 'birthday', description: 'Free dessert in your birthday week', couponCode: null, audience: 'all', startAt: NOW + 5 * DAY, endAt: NOW + 35 * DAY, status: 'scheduled', reach: 5200, redeemed: 0, emoji: '🎂' },
  { id: 'cm4', restaurantId: 'r1', name: 'Come Back Soon', type: 'winback', description: '₹75 off for customers away 21+ days', couponCode: 'BACK4MORE', audience: 'lapsed', startAt: NOW - 3 * DAY, endAt: NOW + 7 * DAY, status: 'active', reach: 640, redeemed: 112, emoji: '💌' },
  { id: 'cm5', restaurantId: 'r2', name: 'Biryani Weekends', type: 'offer', description: '₹100 off on ₹599+', couponCode: 'BIRYANI100', audience: 'all', startAt: NOW - 5 * DAY, endAt: NOW + 12 * DAY, status: 'active', reach: 9800, redeemed: 2100, emoji: '🍗' },
  { id: 'cm6', restaurantId: 'r3', name: 'Double Coins Tuesday', type: 'double_coins', description: '2× coins every Tuesday', couponCode: null, audience: 'gold', startAt: NOW - 20 * DAY, endAt: NOW + 40 * DAY, status: 'active', reach: 1900, redeemed: 760, emoji: '✨' },
];

export const notifications = [
  { id: 'n1', userId: 'u-cust1', title: 'You\'re 1 visit from a Free Cappuccino ☕', body: 'The Brew House stamp card is almost full.', at: NOW - 2 * 3600000, read: false },
  { id: 'n2', userId: 'u-cust1', title: 'Comeback reward unlocked', body: 'BACK4MORE — ₹75 off at The Brew House, valid 7 days.', at: NOW - 26 * 3600000, read: false },
  { id: 'n3', userId: 'u-cust1', title: 'Your order is on the way 🛵', body: 'Matcha & Muffins order is out for delivery.', at: NOW - 30 * 60000, read: true },
];

const actions = ['user.login', 'restaurant.settings.update', 'menu.item.update', 'order.status.update', 'campaign.create', 'coupon.create', 'user.signup', 'payout.processed'];
export const auditLogs = Array.from({ length: 40 }, (_, i) => {
  const actor = pick(users);
  const action = pick(actions);
  return {
    id: `al${i + 1}`, at: NOW - i * between(1, 6) * 3600000, actorId: actor.id, actorName: actor.name, actorRole: actor.role,
    action, target: action.startsWith('order') ? `RP${between(1001, 1150)}` : action.startsWith('restaurant') || action.startsWith('menu') ? pick(restaurants).name : actor.email,
    ip: `103.${between(10, 250)}.${between(10, 250)}.${between(10, 250)}`, device: pick(['Chrome · macOS', 'Safari · iOS', 'Chrome · Android', 'Edge · Windows']),
  };
});

export const seed = () => ({
  version: 3,
  platform: { ...PLATFORM_DEFAULTS },
  restaurants: structuredClone(restaurants),
  menuItems: structuredClone(menuItems),
  users: structuredClone(users),
  orders: structuredClone(orders),
  loyalty: structuredClone(loyalty),
  coupons: structuredClone(coupons),
  campaigns: structuredClone(campaigns),
  notifications: structuredClone(notifications),
  auditLogs: structuredClone(auditLogs),
});
