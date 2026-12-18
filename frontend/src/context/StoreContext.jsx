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
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const StoreContext = createContext(null);

function mapApiUser(user, restaurantId = null) {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    status: user.status,
    wallet: Number(user.wallet || 0),
    joinedAt: user.created_at ? new Date(user.created_at).getTime() : Date.now(),
    myRestaurants: [],
    onboarded: user.role === 'customer' || Boolean(restaurantId),
    addresses: [],
    restaurantId,
    apiManaged: true,
  };
}

function mapApiRestaurant(restaurant, ownerId, defaultSettings = {}) {
  const settings = typeof restaurant.settings === 'string'
    ? JSON.parse(restaurant.settings)
    : restaurant.settings || {};
  return {
    ...restaurant,
    rating: Number(restaurant.rating || 0),
    ratingCount: Number(restaurant.ratingCount ?? restaurant.rating_count ?? 0),
    emoji: restaurant.emoji || '🍽️',
    cover: restaurant.cover || 'from-orange-200 via-amber-200 to-yellow-300',
    costForTwo: Number(restaurant.costForTwo ?? restaurant.cost_for_two ?? 0),
    eta: restaurant.eta || '30 min',
    ...((ownerId || restaurant.ownerId || restaurant.owner_id)
      ? { ownerId: ownerId || restaurant.ownerId || restaurant.owner_id }
      : {}),
    joinedAt: restaurant.joinedAt || restaurant.joined_at
      ? new Date(restaurant.joinedAt || restaurant.joined_at).getTime()
      : Date.now(),
    settings: {
      ...defaultSettings,
      ...settings,
      dineIn: { ...defaultSettings.dineIn, ...settings.dineIn },
      online: { ...defaultSettings.online, ...settings.online },
      modes: { ...defaultSettings.modes, ...settings.modes },
      loyalty: { ...defaultSettings.loyalty, ...settings.loyalty },
    },
    apiManaged: true,
  };
}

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

const emptyCart = { restaurantId: null, items: {}, mode: 'takeaway', table: '', addressId: null, note: '' };

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    return {
      userId: null,
      impersonatorId: null,
      ...saved,
      cart: { ...emptyCart, ...saved.cart, mode: 'takeaway', table: '', addressId: null },
    };
  });

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore quota */ } }, [db]);
  useEffect(() => { try { localStorage.setItem(SESSION, JSON.stringify(session)); } catch { /* ignore */ } }, [session]);

  const currentUser = useMemo(() => db.users.find((u) => u.id === session.userId) || null, [db.users, session.userId]);
  const impersonator = useMemo(() => db.users.find((u) => u.id === session.impersonatorId) || null, [db.users, session.impersonatorId]);
  const defaultRestaurantSettings = db.restaurants[0]?.settings;

  const mergeApiRestaurants = useCallback((records) => {
    const mapped = records.map((restaurant) => mapApiRestaurant(restaurant, undefined, defaultRestaurantSettings));
    const incomingIds = new Set(mapped.map((restaurant) => restaurant.id));

    setDb((d) => {
      const localRestaurants = d.restaurants.filter((restaurant) => (
        !restaurant.apiManaged && !incomingIds.has(restaurant.id)
      ));
      const apiRestaurants = mapped.map((restaurant) => {
        const existing = d.restaurants.find((entry) => entry.id === restaurant.id);
        const existingSettings = existing?.settings || {};
        return {
          ...existing,
          ...restaurant,
          settings: {
            ...existingSettings,
            ...restaurant.settings,
            dineIn: { ...existingSettings.dineIn, ...restaurant.settings.dineIn },
            online: { ...existingSettings.online, ...restaurant.settings.online },
            modes: { ...existingSettings.modes, ...restaurant.settings.modes },
            loyalty: { ...existingSettings.loyalty, ...restaurant.settings.loyalty },
          },
        };
      });
      const apiOwners = mapped.filter((restaurant) => restaurant.ownerId && restaurant.ownerName);
      const users = d.users.map((user) => {
        const restaurant = apiOwners.find((entry) => entry.ownerId === user.id);
        return restaurant ? {
          ...user,
          role: 'restaurant',
          name: restaurant.ownerName,
          email: restaurant.ownerEmail || user.email,
          phone: restaurant.ownerPhone || user.phone || restaurant.phone,
          restaurantId: restaurant.id,
          onboarded: true,
        } : user;
      });
      apiOwners.forEach((restaurant) => {
        if (!users.some((user) => user.id === restaurant.ownerId)) {
          users.push({
            id: restaurant.ownerId,
            role: 'restaurant',
            name: restaurant.ownerName,
            email: restaurant.ownerEmail || '',
            phone: restaurant.ownerPhone || restaurant.phone || '',
            status: 'active',
            wallet: 0,
            joinedAt: restaurant.joinedAt,
            myRestaurants: [],
            onboarded: true,
            addresses: [],
            restaurantId: restaurant.id,
          });
        }
      });
      return { ...d, restaurants: [...localRestaurants, ...apiRestaurants], users };
    });

    return mapped;
  }, [defaultRestaurantSettings]);

  const refreshActiveRestaurants = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/restaurants`);
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to load current restaurants.' };
      if (!Array.isArray(result?.restaurants)) return { error: 'The API returned an invalid restaurant list.' };
      return { restaurants: mergeApiRestaurants(result.restaurants) };
    } catch {
      return { error: 'Cannot connect to the Repeato API to load current restaurants.' };
    }
  }, [mergeApiRestaurants]);

  const refreshAdminRestaurants = useCallback(async () => {
    if (!session.apiToken) return { error: 'Admin sign-in is required to load restaurant approvals.' };
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/restaurants`, {
        headers: { Authorization: `Bearer ${session.apiToken}` },
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to load restaurant approvals.' };
      if (!Array.isArray(result?.restaurants)) return { error: 'The API returned an invalid restaurant approval list.' };
      return { restaurants: mergeApiRestaurants(result.restaurants) };
    } catch {
      return { error: 'Cannot connect to the Repeato API to load restaurant approvals.' };
    }
  }, [mergeApiRestaurants, session.apiToken]);

  const refreshRestaurantMenu = useCallback(async (restaurantId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/restaurants/${restaurantId}/menu`);
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to load this restaurant menu.' };
      if (!Array.isArray(result?.menuItems)) return { error: 'The API returned an invalid restaurant menu.' };
      const menuItems = result.menuItems;
      setDb((d) => ({
        ...d,
        menuItems: [
          ...d.menuItems.filter((item) => item.restaurantId !== restaurantId),
          ...menuItems,
        ],
      }));
      return { menuItems };
    } catch {
      return { error: 'Cannot connect to the Repeato API to load this restaurant menu.' };
    }
  }, []);

  const audit = useCallback((action, target, actor) => {
    setDb((d) => {
      const a = actor || d.users.find((u) => u.id === session.userId);
      return { ...d, auditLogs: [{ id: uid('al'), at: Date.now(), actorId: a?.id, actorName: a?.name || 'System', actorRole: a?.role || 'system', action, target, ip: '49.37.12.8', device: navigator.userAgent.includes('Mobile') ? 'Mobile browser' : 'Desktop browser' }, ...d.auditLogs].slice(0, 500) };
    });
  }, [session.userId]);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const startSession = useCallback((user, method) => {
    setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: null }));
    setDb((d) => ({ ...d, users: d.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: Date.now() } : u)) }));
    audit(`user.login.${method}`, user.email, user);
  }, [audit]);

  const login = useCallback((email, password) => {
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (user?.role === 'admin') return { error: 'Admin accounts must sign in at /admin.' };
    if (!user?.password) return { apiRequired: true };
    if (user.password !== password) return { error: 'Incorrect email or password' };
    if (user.status === 'blocked') return { error: 'This account has been suspended. Contact support.' };
    startSession(user, 'password');
    return { user };
  }, [db.users, startSession]);

  const loginCustomer = useCallback(async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Sign in failed.' };
      if (result?.user?.role !== 'customer' || !result.token) {
        return { error: 'Please use a customer account.' };
      }

      const user = mapApiUser(result.user);
      setDb((d) => ({
        ...d,
        users: d.users.some((entry) => entry.id === user.id)
          ? d.users.map((entry) => (entry.id === user.id ? { ...entry, ...user } : entry))
          : [...d.users, user],
      }));
      setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: result.token }));
      audit('user.login.password', user.email, user);
      return { user };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend and database are available.' };
    }
  }, [audit]);

  const loginRestaurant = useCallback(async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Sign in failed.' };
      if (result?.user?.role !== 'restaurant' || !result.token) {
        return { error: 'This account is not a restaurant partner account.' };
      }

      const profileResponse = await fetch(`${API_BASE_URL}/api/restaurant/profile`, {
        headers: { Authorization: `Bearer ${result.token}` },
      });
      const profileResult = await profileResponse.json().catch(() => null);
      if (!profileResponse.ok) return { error: profileResult?.error || 'Unable to load your restaurant profile.' };
      const restaurants = (profileResult?.restaurants || []).map((restaurant) => (
        mapApiRestaurant(restaurant, result.user.id, defaultRestaurantSettings)
      ));
      const restaurantId = restaurants[0]?.id || null;
      const user = mapApiUser(result.user, restaurantId);

      setDb((d) => ({
        ...d,
        users: d.users.some((entry) => entry.id === user.id)
          ? d.users.map((entry) => (entry.id === user.id ? { ...entry, ...user } : entry))
          : [...d.users, user],
        restaurants: [
          ...d.restaurants.filter((entry) => !restaurants.some((restaurant) => restaurant.id === entry.id)),
          ...restaurants,
        ],
      }));
      setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: result.token }));
      audit('user.login.password', user.email, user);
      return { user };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend and database are available.' };
    }
  }, [audit, defaultRestaurantSettings]);

  const signupRestaurant = useCallback(async ({ name, email, phone, password }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role: 'restaurant' }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to create the restaurant partner account.' };
      if (result?.user?.role !== 'restaurant' || !result.token) {
        return { error: 'The server did not create a restaurant partner account.' };
      }

      const user = mapApiUser(result.user);
      setDb((d) => ({
        ...d,
        users: d.users.some((entry) => entry.id === user.id)
          ? d.users.map((entry) => (entry.id === user.id ? { ...entry, ...user } : entry))
          : [...d.users, user],
      }));
      setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: result.token }));
      audit('user.signup', user.email, user);
      return { user };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend and database are available.' };
    }
  }, [audit]);

  const loginAdmin = useCallback(async (email, password) => {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend is running.' };
    }

    const result = await response.json().catch(() => null);
    if (!response.ok) return { error: result?.error || 'Admin sign-in failed.' };
    if (!result?.user || result.user.role !== 'admin' || !result.token) {
      return { error: 'This account does not have administrator access.' };
    }

    const user = {
      id: result.user.id,
      role: result.user.role,
      name: result.user.name,
      email: result.user.email,
      phone: result.user.phone || '',
      status: result.user.status,
      wallet: Number(result.user.wallet || 0),
      joinedAt: result.user.created_at ? new Date(result.user.created_at).getTime() : Date.now(),
      myRestaurants: [],
      onboarded: true,
      addresses: [],
    };
    setDb((d) => ({
      ...d,
      users: d.users.some((entry) => entry.id === user.id)
        ? d.users.map((entry) => (entry.id === user.id ? { ...entry, ...user } : entry))
        : [...d.users, user],
    }));
    setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: result.token }));
    audit('user.login.password', user.email, user);
    return { user };
  }, [audit]);

  const verifyAdminSession = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        headers: { Authorization: `Bearer ${session.apiToken}` },
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to verify admin access.' };
      return { user: result?.user };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend is running.' };
    }
  }, [session.apiToken]);

  /** OTP sign-in maps a verified demo identity to a local user. */
  const loginWithIdentity = useCallback((identifier, method) => {
    const id = identifier.replace(/\s/g, '').toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === id || u.phone.replace(/\s/g, '') === id || u.id === identifier);
    if (!user) return { error: 'No account found. Create one in a few seconds.' };
    if (user.role === 'admin') return { error: 'Admin accounts must sign in at /admin.' };
    if (user.role === 'restaurant' && !user.password) return { error: 'Restaurant partners must sign in with email and password.' };
    if (user.status === 'blocked') return { error: 'This account has been suspended.' };
    startSession(user, method);
    return { user };
  }, [db.users, startSession]);

  const signup = useCallback(async ({ name, email, phone, password }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role: 'customer' }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to create your account.' };
      if (result?.user?.role !== 'customer' || !result.token) {
        return { error: 'The server did not create a customer account.' };
      }

      const user = mapApiUser(result.user);
      setDb((d) => ({
        ...d,
        users: d.users.some((entry) => entry.id === user.id)
          ? d.users.map((entry) => (entry.id === user.id ? { ...entry, ...user } : entry))
          : [...d.users, user],
      }));
      setSession((s) => ({ ...s, userId: user.id, impersonatorId: null, apiToken: result.token }));
      audit('user.signup', user.email, user);
      return { user };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend and database are available.' };
    }
  }, [audit]);

  const logout = useCallback(() => setSession({ userId: null, impersonatorId: null, apiToken: null, cart: emptyCart }), []);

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
  const clearCart = useCallback(() => setSession((s) => ({ ...s, cart: { ...emptyCart } })), []);

  // ── Orders ────────────────────────────────────────────────────────────────
  const placeOrder = useCallback(({ restaurantId, lines, couponId, coinsToUse, walletToUse, note }) => {
    const user = currentUser;
    const restaurant = db.restaurants.find((r) => r.id === restaurantId);
    const key = `${user.id}:${restaurantId}`;
    const L = db.loyalty[key] || { userId: user.id, restaurantId, coins: 0, visits: 0, stamps: 0, lifetimeSpend: 0, lastVisit: 0 };
    const coupon = db.coupons.find((c) => c.id === couponId) || null;
    const bill = computeBill(lines, restaurant, db.platform, { mode: 'takeaway', coupon, coinsToUse, walletToUse, coinBalance: L.coins, walletBalance: user.wallet, userId: user.id });
    const activeCampaigns = db.campaigns.filter((c) => c.restaurantId === restaurantId && c.status === 'active');
    const rewards = computeRewards({ bill, restaurant, platform: db.platform, loyaltyEntry: L, paymentMethod: 'cash', activeCampaigns });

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
      mode: 'takeaway', table: null, address: null, note,
      bill: {
        itemTotal: bill.itemTotal, couponDiscount: bill.couponDiscount, couponCode: bill.couponDiscount ? coupon.code : null, serviceCharge: bill.serviceCharge,
        packaging: bill.packaging, delivery: bill.delivery, gst: bill.gst, gstRate: bill.gstRate, platformFee: bill.platformFee,
        coinsRedeemed: bill.coinsUsed, walletUsed: bill.walletUsed, total: bill.total, payable: bill.payable,
      },
      payment: { method: 'cash', status: bill.payable > 0 ? 'pending' : 'paid', txnId: null },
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

  const updateRestaurantRemote = useCallback(async (id, patch, label = 'restaurant.update') => {
    const restaurant = db.restaurants.find((entry) => entry.id === id);
    if (!restaurant) return { error: 'Restaurant not found.' };
    if (!restaurant.apiManaged) {
      updateRestaurant(id, patch, label);
      return { ok: true };
    }
    if (currentUser?.role !== 'restaurant' || !session.apiToken) {
      return { error: 'Restaurant owner sign-in is required to save this profile.' };
    }

    const { settings, ...fields } = patch;
    try {
      const response = await fetch(`${API_BASE_URL}/api/restaurants/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.apiToken}`,
        },
        body: JSON.stringify({
          ...fields,
          ...(settings ? { settings: { ...restaurant.settings, ...settings } } : {}),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to save the restaurant profile.' };
      updateRestaurant(id, patch, label);
      return { ok: true };
    } catch {
      return { error: 'Cannot connect to the Repeato API to save the restaurant profile.' };
    }
  }, [currentUser?.role, db.restaurants, session.apiToken, updateRestaurant]);

  const createRestaurant = useCallback((data) => {
    const id = data.id || uid('r');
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

  const createRestaurantRemote = useCallback(async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/restaurants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.apiToken}` },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to submit the restaurant profile.' };
      if (!result?.restaurant?.id) return { error: 'The server did not return a restaurant profile.' };
      return { restaurant: result.restaurant };
    } catch {
      return { error: 'Cannot connect to the Repeato API. Check that the backend and database are available.' };
    }
  }, [session.apiToken]);

  const setRestaurantStatus = useCallback(async (id, status) => {
    const restaurant = db.restaurants.find((entry) => entry.id === id);
    if (!restaurant) return { error: 'Restaurant not found.' };

    if (restaurant.apiManaged) {
      if (currentUser?.role !== 'admin' || !session.apiToken) {
        return { error: 'An authenticated admin session is required to change this restaurant status.' };
      }
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/restaurants/${id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.apiToken}`,
          },
          body: JSON.stringify({ status }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) return { error: result?.error || 'Unable to update restaurant status.' };
      } catch {
        return { error: 'Cannot connect to the Repeato API to update restaurant status.' };
      }
    }

    updateRestaurant(id, { status }, `restaurant.${status}`);
    return { ok: true };
  }, [currentUser?.role, db.restaurants, session.apiToken, updateRestaurant]);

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
    login, loginCustomer, loginRestaurant, signupRestaurant, signup, loginAdmin, verifyAdminSession, apiToken: session.apiToken, loginWithIdentity, logout, impersonate, stopImpersonating,
    refreshActiveRestaurants, refreshAdminRestaurants, refreshRestaurantMenu,
    updateUser, setUserStatus, setCart, addToCart, clearCart,
    placeOrder, updateOrderStatus, rateOrder,
    updateRestaurant, updateRestaurantRemote, createRestaurant, createRestaurantRemote, setRestaurantStatus, upsertMenuItem, deleteMenuItem,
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
