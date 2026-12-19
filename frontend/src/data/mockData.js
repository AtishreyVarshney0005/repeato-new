// ─────────────────────────────────────────────────────────────────────────────
// Public catalog examples and platform defaults. Account-specific data is loaded
// from the authenticated API and is never seeded into the browser store.
// ─────────────────────────────────────────────────────────────────────────────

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
  modes: { dineIn: false, delivery: false, takeaway: true },
  loyalty: { coinsPer100: 5, maxRedeemPct: 20, stampTarget: 5, stampReward: 'Free beverage (up to ₹200)', stampRewardValue: 200 },
  ...o,
});

export const restaurants = [
  {
    id: 'r1', name: 'The Brew House', type: 'Cafe', cuisine: 'Coffee · Bakes · Breakfast', area: 'Indiranagar', city: 'Bengaluru',
    rating: 4.6, ratingCount: 1284, emoji: '☕', cover: 'from-amber-200 via-orange-200 to-orange-400', costForTwo: 600, eta: '25–30 min',
    status: 'active', phone: '+91 98450 11223', address: '12, 100 Feet Rd, Indiranagar', joinedAt: NOW - 220 * DAY,
    settings: defaultSettings({ gstin: '29ABCDE1234F1Z5', fssai: '11223344556677', loyalty: { coinsPer100: 6, maxRedeemPct: 25, stampTarget: 5, stampReward: 'Free Cappuccino', stampRewardValue: 220 } }),
  },
  {
    id: 'r2', name: 'Spice Route Kitchen', type: 'Restaurant', cuisine: 'North Indian · Biryani · Tandoor', area: 'Koramangala', city: 'Bengaluru',
    rating: 4.4, ratingCount: 3021, emoji: '🍛', cover: 'from-red-200 via-orange-300 to-amber-400', costForTwo: 900, eta: '35–40 min',
    status: 'active', phone: '+91 98450 22334', address: '80 Feet Rd, Koramangala 4th Block', joinedAt: NOW - 180 * DAY,
    settings: defaultSettings({ gstin: '29FGHIJ5678K1Z2', fssai: '22334455667788', dineIn: { serviceChargePct: 7.5, tables: 24 }, online: { priceMarkupPct: 12, packagingFee: 30, deliveryFee: 45, freeDeliveryAbove: 699, minOrder: 199, radiusKm: 7 } }),
  },
  {
    id: 'r3', name: 'Matcha & Muffins', type: 'Cafe', cuisine: 'Tea · Desserts · Healthy', area: 'HSR Layout', city: 'Bengaluru',
    rating: 4.7, ratingCount: 642, emoji: '🍵', cover: 'from-lime-200 via-emerald-200 to-teal-300', costForTwo: 500, eta: '20–25 min',
    status: 'active', phone: '+91 98450 33445', address: '27th Main, HSR Sector 2', joinedAt: NOW - 120 * DAY,
    settings: defaultSettings({ gstin: '29KLMNO9012P1Z8', fssai: '33445566778899', loyalty: { coinsPer100: 8, maxRedeemPct: 30, stampTarget: 6, stampReward: 'Free Matcha Latte', stampRewardValue: 240 } }),
  },
  {
    id: 'r4', name: 'Slice of Napoli', type: 'Restaurant', cuisine: 'Pizza · Pasta · Italian', area: 'Whitefield', city: 'Bengaluru',
    rating: 4.3, ratingCount: 1876, emoji: '🍕', cover: 'from-rose-200 via-red-200 to-orange-300', costForTwo: 1100, eta: '30–35 min',
    status: 'active', phone: '+91 98450 44556', address: 'ITPL Main Rd, Whitefield', joinedAt: NOW - 90 * DAY,
    settings: defaultSettings({ gstin: '29PQRST3456U1Z1', fssai: '44556677889900', online: { priceMarkupPct: 8, packagingFee: 25, deliveryFee: 50, freeDeliveryAbove: 799, minOrder: 249, radiusKm: 8 } }),
  },
  {
    id: 'r5', name: 'Dosa Junction', type: 'Restaurant', cuisine: 'South Indian · Filter Coffee', area: 'Jayanagar', city: 'Bengaluru',
    rating: 4.5, ratingCount: 4210, emoji: '🥞', cover: 'from-yellow-200 via-amber-200 to-orange-300', costForTwo: 350, eta: '20–25 min',
    status: 'active', phone: '+91 98450 55667', address: '11th Main, Jayanagar 4th Block', joinedAt: NOW - 300 * DAY,
    settings: defaultSettings({ gstin: '29UVWXY7890Z1Z4', fssai: '55667788990011', dineIn: { serviceChargePct: 0, tables: 30 }, online: { priceMarkupPct: 10, packagingFee: 15, deliveryFee: 30, freeDeliveryAbove: 299, minOrder: 99, radiusKm: 5 } }),
  },
  {
    id: 'r6', name: 'Cold Press Co.', type: 'Cafe', cuisine: 'Juices · Smoothies · Bowls', area: 'MG Road', city: 'Bengaluru',
    rating: 4.2, ratingCount: 210, emoji: '🥤', cover: 'from-pink-200 via-fuchsia-200 to-violet-300', costForTwo: 450, eta: '20 min',
    status: 'pending', phone: '+91 98450 66778', address: 'Church St, MG Road', joinedAt: NOW - 3 * DAY,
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
  loyalty: {},
  coupons: [],
  campaigns: [],
  notifications: [],
  auditLogs: [],
});
