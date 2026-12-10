// ─────────────────────────────────────────────────────────────────────────────
// Single client-side store standing in for the backend.
// Each action maps to one future API call (see README → "API contract").
// State is persisted to localStorage so the demo survives refreshes.
// ─────────────────────────────────────────────────────────────────────────────
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seed } from '../data/mockData.js';
import { computeBill, computeRewards } from '../lib/pricing.js';
import { uid } from '../lib/format.js';

const KEY = 'repeato-db-v3';
const SESSION = 'repeato-session-v3';
const StoreContext = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === 3) return parsed;
    }
  } catch { /* storage unavailable – fall back to fresh seed */ }
  return seed();
}
function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION)) || {}; } catch { return {}; }
}

const emptyCart = { restaurantId: null, items: {}, mode: 'dine-in', table: '', addressId: null, note: '' };

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);
  const [session, setSession] = useState(() => ({ userId: null, impersonatorId: null, cart: emptyCart, ...loadSession() }));

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore quota */ } }, [db]);
  useEffect(() => { try { localStorage.setItem(SESSION, JSON.stringify(session)); } catch { /* ignore */ } }, [session]);

  const currentUser = useMemo(() => db.users.find((u) => u.id === session.userId) || null, [db.users, session.userId]);
  const impersonator = useMemo(() => db.users.find((u) => u.id === session.impersonatorId) || null, [db.users, session.impersonatorId]);

  const audit = useCallback((action, target, actor) => {
    setDb((d) => {
      const a = actor || d.users.find((u) => u.id === session.userId);
      return { ...d, auditLogs: [{ id: uid('al'), at: Date.now(), actorId: a?.id, actorName: a?.name || 'System', actorRole: a?.role || 'system', action, target, ip: '49.37.12.8', device: navigator.userAgent.includes('Mobile') ? 'Mobile browser' : 'Desktop browser' }, ...d.auditLogs].slice(0, 500) };
    });
  }, [session.userId]);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const startSession = useCallback((user, method) => {
    setSession((s) => ({ ...s, userId: user.id, impersonatorId: null }));
    setDb((d) => ({ ...d, users: d.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: Date.now() } : u)) }));
    audit(`user.login.${method}`, user.email, user);
  }, [audit]);

  const login = useCallback((email, password) => {
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) return { error: 'Incorrect email or password' };
    if (user.status === 'blocked') return { error: 'This account has been suspended. Contact support.' };
    startSession(user, 'password');
    return { user };
  }, [db.users, startSession]);

  /** OTP / passkey / Google / Microsoft – identity is verified by the provider, we only map it to a user */
  const loginWithIdentity = useCallback((identifier, method) => {
    const id = identifier.replace(/\s/g, '').toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === id || u.phone.replace(/\s/g, '') === id || u.id === identifier);
    if (!user) return { error: 'No account found. Create one in a few seconds.' };
    if (user.status === 'blocked') return { error: 'This account has been suspended.' };
    startSession(user, method);
    return { user };
  }, [db.users, startSession]);

  const signup = useCallback(({ name, email, phone, password, role = 'customer' }) => {
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { error: 'An account with this email already exists' };
    const user = {
      id: uid('u'), role, name, email, phone, password, status: 'active', joinedAt: Date.now(), wallet: role === 'customer' ? db.platform.welcomeWallet : 0,
      myRestaurants: [], onboarded: role !== 'customer', addresses: [], passkey: false, restaurantId: null,
    };
    setDb((d) => ({
      ...d, users: [...d.users, user],
      notifications: role === 'customer' ? [{ id: uid('n'), userId: user.id, title: `Welcome to Repeato! ₹${d.platform.welcomeWallet} added to your wallet 🎉`, body: 'Use code WELCOME50 for ₹50 off your first order.', at: Date.now(), read: false }, ...d.notifications] : d.notifications,
    }));
    setSession((s) => ({ ...s, userId: user.id, impersonatorId: null }));
    audit('user.signup', email, user);
    return { user };
  }, [db.users, db.platform.welcomeWallet, audit]);

  const logout = useCallback(() => setSession({ userId: null, impersonatorId: null, cart: emptyCart }), []);

  // Admin "view as" – lets admins walk through every page as any user
  const impersonate = useCallback((userId) => {
    const target = db.users.find((u) => u.id === userId);
    audit('admin.impersonate', target?.email);
    setSession((s) => ({ ...s, impersonatorId: s.impersonatorId || s.userId, userId, cart: emptyCart }));
  }, [db.users, audit]);
  const stopImpersonating = useCallback(() => setSession((s) => ({ ...s, userId: s.impersonatorId, impersonatorId: null, cart: emptyCart })), []);

  // ── Users ─────────────────────────────────────────────────────────────────
  const updateUser = useCallback((id, patch) => setDb((d) => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) })), []);
  const setUserStatus = useCallback((id, status) => {
    updateUser(id, { status });
    audit(`user.${status === 'blocked' ? 'block' : 'unblock'}`, db.users.find((u) => u.id === id)?.email);
  }, [updateUser, audit, db.users]);

  // ── Cart ──────────────────────────────────────────────────────────────────
  const cart = session.cart || emptyCart;
  const setCart = useCallback((patch) => setSession((s) => ({ ...s, cart: { ...(s.cart || emptyCart), ...patch } })), []);
  const addToCart = useCallback((item, delta = 1) => {
    setSession((s) => {
      let c = s.cart || emptyCart;
      if (c.restaurantId && c.restaurantId !== item.restaurantId) c = { ...emptyCart, mode: c.mode };
      const qty = Math.max(0, (c.items[item.id] || 0) + delta);
      const items = { ...c.items };
      if (qty === 0) delete items[item.id]; else items[item.id] = qty;
      return { ...s, cart: { ...c, restaurantId: Object.keys(items).length ? item.restaurantId : null, items } };
    });
  }, []);
  const clearCart = useCallback(() => setSession((s) => ({ ...s, cart: { ...emptyCart, mode: s.cart?.mode || 'dine-in' } })), []);

  // ── Orders ────────────────────────────────────────────────────────────────
  const placeOrder = useCallback(({ restaurantId, lines, mode, table, address, couponId, coinsToUse, walletToUse, paymentMethod, note }) => {
    const user = currentUser;
    const restaurant = db.restaurants.find((r) => r.id === restaurantId);
    const key = `${user.id}:${restaurantId}`;
    const L = db.loyalty[key] || { userId: user.id, restaurantId, coins: 0, visits: 0, stamps: 0, lifetimeSpend: 0, lastVisit: 0 };
    const coupon = db.coupons.find((c) => c.id === couponId) || null;
    const bill = computeBill(lines, restaurant, db.platform, { mode, coupon, coinsToUse, walletToUse, coinBalance: L.coins, walletBalance: user.wallet, userId: user.id });
    const activeCampaigns = db.campaigns.filter((c) => c.restaurantId === restaurantId && c.status === 'active');
    const rewards = computeRewards({ bill, restaurant, platform: db.platform, loyaltyEntry: L, paymentMethod, activeCampaigns });

    let rewardCoupon = null;
    if (rewards.stampCardCompleted) {
      rewardCoupon = {
        id: uid('cp'), code: `STAMP${Math.random().toString(36).slice(2, 6).toUpperCase()}`, title: rewards.stampReward, restaurantId,
        type: 'flat', value: rewards.stampRewardValue, minOrder: 0, maxDiscount: rewards.stampRewardValue, expiresAt: Date.now() + 30 * 86400000,
        userId: user.id, usedBy: [], active: true,
      };
    }
    const order = {
      id: `RP${1000 + db.orders.length + 1 + Math.floor(Math.random() * 90)}`, userId: user.id, restaurantId,
      items: bill.priced.map((p) => ({ itemId: p.item.id, name: p.item.name, emoji: p.item.emoji, qty: p.qty, price: p.price, veg: p.item.veg })),
      mode, table: mode === 'dine-in' ? table : null, address: mode === 'delivery' ? address : null, note,
      bill: {
        itemTotal: bill.itemTotal, couponDiscount: bill.couponDiscount, couponCode: bill.couponDiscount ? coupon.code : null, serviceCharge: bill.serviceCharge,
        packaging: bill.packaging, delivery: bill.delivery, gst: bill.gst, gstRate: bill.gstRate, platformFee: bill.platformFee,
        coinsRedeemed: bill.coinsUsed, walletUsed: bill.walletUsed, total: bill.total, payable: bill.payable,
      },
      payment: { method: paymentMethod, status: paymentMethod === 'cash' ? 'pending' : 'paid', txnId: paymentMethod === 'cash' ? null : `TXN${Date.now().toString().slice(-8)}` },
      status: 'placed', createdAt: Date.now(),
      rewards: { coins: rewards.coins + rewards.scratchBonus, baseCoins: rewards.coins, scratchBonus: rewards.scratchBonus, cashback: rewards.cashback, coupon: rewardCoupon?.code || null, stamp: true, multiplier: rewards.multiplier, doubleCoins: rewards.doubleCoins, stampsAfter: rewards.stampsAfter, stampTarget: rewards.stampTarget, stampCardCompleted: rewards.stampCardCompleted, stampReward: rewards.stampReward, tierName: rewards.tierName },
    };

    setDb((d) => ({
      ...d,
      orders: [order, ...d.orders],
      loyalty: {
        ...d.loyalty,
        [key]: { ...L, coins: L.coins - bill.coinsUsed + rewards.coins + rewards.scratchBonus, visits: L.visits + 1, stamps: rewards.stampsAfter, lifetimeSpend: L.lifetimeSpend + bill.total, lastVisit: Date.now() },
      },
      users: d.users.map((u) => (u.id === user.id ? { ...u, wallet: Math.round((u.wallet - bill.walletUsed + rewards.cashback) * 100) / 100, myRestaurants: u.myRestaurants?.includes(restaurantId) ? u.myRestaurants : [...(u.myRestaurants || []), restaurantId] } : u)),
      coupons: [
        ...(rewardCoupon ? [rewardCoupon] : []),
        ...d.coupons.map((c) => (c.id === coupon?.id && bill.couponDiscount ? { ...c, usedBy: [...c.usedBy, user.id] } : c)),
      ],
      notifications: [
        { id: uid('n'), userId: user.id, title: `+${rewards.coins + rewards.scratchBonus} coins at ${restaurant.name}`, body: rewardCoupon ? `Stamp card complete! ${rewards.stampReward} unlocked (${rewardCoupon.code}).` : `${rewards.stampTarget - rewards.stampsAfter} more visit(s) to unlock ${rewards.stampReward}.`, at: Date.now(), read: false },
        ...d.notifications,
      ],
    }));
    audit('order.create', order.id);
    return order;
  }, [currentUser, db, audit]);

  const updateOrderStatus = useCallback((orderId, status) => {
    setDb((d) => ({ ...d, orders: d.orders.map((o) => (o.id === orderId ? { ...o, status, payment: status === 'completed' && o.payment.method === 'cash' ? { ...o.payment, status: 'paid' } : status === 'cancelled' && o.payment.status === 'paid' ? { ...o.payment, status: 'refunded' } : o.payment } : o)) }));
    audit(`order.status.${status}`, orderId);
  }, [audit]);

  const rateOrder = useCallback((orderId, rating) => setDb((d) => ({ ...d, orders: d.orders.map((o) => (o.id === orderId ? { ...o, rating } : o)) })), []);

  // ── Restaurants ───────────────────────────────────────────────────────────
  const updateRestaurant = useCallback((id, patch, label = 'restaurant.update') => {
    setDb((d) => ({ ...d, restaurants: d.restaurants.map((r) => (r.id === id ? { ...r, ...patch, settings: patch.settings ? { ...r.settings, ...patch.settings } : r.settings } : r)) }));
    audit(label, db.restaurants.find((r) => r.id === id)?.name);
  }, [audit, db.restaurants]);

  const createRestaurant = useCallback((data) => {
    const id = uid('r');
    const base = db.restaurants[0].settings;
    const restaurant = {
      id, status: 'pending', rating: 0, ratingCount: 0, emoji: data.type === 'Cafe' ? '☕' : '🍽️', cover: 'from-orange-200 via-amber-200 to-yellow-300',
      costForTwo: 500, eta: '30 min', ownerId: currentUser.id, joinedAt: Date.now(), ...data,
      settings: { ...structuredClone(base), gstin: data.gstin || '', fssai: data.fssai || '', ...(data.settings || {}) },
    };
    setDb((d) => ({ ...d, restaurants: [...d.restaurants, restaurant], users: d.users.map((u) => (u.id === currentUser.id ? { ...u, restaurantId: id } : u)) }));
    audit('restaurant.create', data.name);
    return restaurant;
  }, [db.restaurants, currentUser, audit]);

  const setRestaurantStatus = useCallback((id, status) => updateRestaurant(id, { status }, `restaurant.${status}`), [updateRestaurant]);

  const upsertMenuItem = useCallback((item) => {
    setDb((d) => {
      const exists = d.menuItems.some((m) => m.id === item.id);
      return { ...d, menuItems: exists ? d.menuItems.map((m) => (m.id === item.id ? { ...m, ...item } : m)) : [...d.menuItems, { ...item, id: item.id || uid(`${item.restaurantId}-m`) }] };
    });
    audit('menu.item.upsert', item.name);
  }, [audit]);
  const deleteMenuItem = useCallback((id) => { setDb((d) => ({ ...d, menuItems: d.menuItems.filter((m) => m.id !== id) })); audit('menu.item.delete', id); }, [audit]);

  // ── Campaigns & coupons ───────────────────────────────────────────────────
  const createCampaign = useCallback((c) => {
    const campaign = { id: uid('cm'), reach: 0, redeemed: 0, ...c, status: c.startAt > Date.now() ? 'scheduled' : 'active' };
    setDb((d) => ({
      ...d,
      campaigns: [campaign, ...d.campaigns],
      coupons: c.couponCode ? [{ id: uid('cp'), code: c.couponCode, title: c.description, restaurantId: c.restaurantId, type: c.discountType, value: Number(c.value), minOrder: Number(c.minOrder || 0), maxDiscount: Number(c.maxDiscount || c.value), expiresAt: c.endAt, userId: null, usedBy: [], active: true }, ...d.coupons] : d.coupons,
    }));
    audit('campaign.create', c.name);
    return campaign;
  }, [audit]);
  const updateCampaign = useCallback((id, patch) => { setDb((d) => ({ ...d, campaigns: d.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)) })); audit('campaign.update', id); }, [audit]);
  const setCouponActive = useCallback((id, active) => { setDb((d) => ({ ...d, coupons: d.coupons.map((c) => (c.id === id ? { ...c, active } : c)) })); audit(`coupon.${active ? 'enable' : 'disable'}`, id); }, [audit]);

  // ── Platform ──────────────────────────────────────────────────────────────
  const updatePlatform = useCallback((patch) => { setDb((d) => ({ ...d, platform: { ...d.platform, ...patch } })); audit('platform.settings.update', Object.keys(patch).join(', ')); }, [audit]);
  const markNotificationsRead = useCallback((userId) => setDb((d) => ({ ...d, notifications: d.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) })), []);
  const resetDemo = useCallback(() => { setDb(seed()); setSession({ userId: null, impersonatorId: null, cart: emptyCart }); }, []);

  const value = {
    db, currentUser, impersonator, cart, audit,
    login, loginWithIdentity, signup, logout, impersonate, stopImpersonating,
    updateUser, setUserStatus, setCart, addToCart, clearCart,
    placeOrder, updateOrderStatus, rateOrder,
    updateRestaurant, createRestaurant, setRestaurantStatus, upsertMenuItem, deleteMenuItem,
    createCampaign, updateCampaign, setCouponActive, updatePlatform, markNotificationsRead, resetDemo,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);

/** Convenience selectors */
export function useLoyalty(userId, restaurantId) {
  const { db } = useStore();
  return db.loyalty[`${userId}:${restaurantId}`] || { coins: 0, visits: 0, stamps: 0, lifetimeSpend: 0, lastVisit: 0 };
}
