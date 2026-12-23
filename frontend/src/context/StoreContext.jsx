// ─────────────────────────────────────────────────────────────────────────────
// The store combines the public catalog with account data hydrated from the API.
// The authenticated account's data is refreshed from the API on session restore.
// ─────────────────────────────────────────────────────────────────────────────
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seed } from '../data/mockData.js';
import { uid } from '../lib/format.js';

const KEY = 'repeato-db-v4';
const LEGACY_KEY = 'repeato-db-v3';
const SESSION = 'repeato-session-v3';
const REMOVED_DEMO_RESTAURANT_IDS = new Set(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
const API_BASE_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : '')).replace(/\/+$/, '');
const PUBLIC_RESTAURANTS_CACHE_MS = 30000;
const RESTAURANT_MENU_CACHE_MS = 60000;
let publicRestaurantsCache = null;
let publicRestaurantsCachedAt = 0;
let publicRestaurantsRequest = null;
const restaurantMenuCache = new Map();
const restaurantMenuRequests = new Map();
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

function catalogLoadError(resource, customerMessage, details) {
  console.error(`Failed to load ${resource}:`, details);
  return { error: customerMessage };
}

function timestamp(value) {
  const parsed = typeof value === 'number' ? value : new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function mapApiOrder(order) {
  return {
    ...order,
    createdAt: timestamp(order.createdAt),
    walletRefund: order.walletRefund ? {
      ...order.walletRefund,
      amount: Number(order.walletRefund.amount || 0),
      createdAt: timestamp(order.walletRefund.createdAt),
      creditedAt: order.walletRefund.creditedAt ? timestamp(order.walletRefund.creditedAt) : null,
    } : null,
    rating: order.rating == null ? null : Number(order.rating),
    reviewSubmitted: Boolean(order.reviewSubmitted),
    restaurantReview: order.restaurantReview ? {
      ...order.restaurantReview,
      rating: Number(order.restaurantReview.rating),
    } : null,
    items: (order.items || []).map((item) => ({
      ...item,
      qty: Number(item.qty || 0),
      price: Number(item.price || 0),
      review: item.review ? { ...item.review, rating: Number(item.review.rating) } : null,
    })),
    restaurantName: order.restaurantName || order.restaurant?.name || '',
    bill: Object.fromEntries(Object.entries(order.bill || {}).map(([key, value]) => [key, Number(value || 0)])),
    apiManaged: true,
  };
}

function mapApiLoyalty(entry, userId) {
  return {
    ...entry,
    userId,
    coins: Number(entry.coins || 0),
    visits: Number(entry.visits || 0),
    stamps: Number(entry.stamps || 0),
    lifetimeSpend: Number(entry.lifetimeSpend || 0),
    lastVisit: timestamp(entry.lastVisit),
    apiManaged: true,
  };
}

function mapApiCoupon(coupon, userId) {
  const asArray = (value) => {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : [];
  };
  const usageCountForCustomer = Number(coupon.usageCountForCustomer || 0);
  const maxUsesPerCustomer = Number(coupon.maxUsesPerCustomer ?? 1);
  return {
    ...coupon,
    type: coupon.discountType || coupon.type,
    value: Number(coupon.value || 0),
    minOrder: Number(coupon.minOrder || 0),
    maxDiscount: coupon.maxDiscount == null ? null : Number(coupon.maxDiscount),
    startsAt: coupon.startsAt ? timestamp(coupon.startsAt) : null,
    expiresAt: coupon.expiresAt ? timestamp(coupon.expiresAt) : null,
    userId: coupon.userId || null,
    visibleToCustomers: Boolean(coupon.visibleToCustomers ?? true),
    targetAudience: coupon.targetAudience || 'all',
    maxTotalUses: coupon.maxTotalUses == null ? null : Number(coupon.maxTotalUses),
    maxUsesPerCustomer,
    usageCount: Number(coupon.usageCount || 0),
    usageCountForCustomer,
    restaurantIds: coupon.restaurantIds || coupon.applicableRestaurantIds || (coupon.restaurantId ? [coupon.restaurantId] : []),
    customerIds: coupon.customerIds || [],
    assignedCustomers: coupon.assignedCustomers || [],
    applicableCategories: asArray(coupon.applicableCategories),
    applicableProductIds: asArray(coupon.applicableProductIds),
    usedBy: usageCountForCustomer >= maxUsesPerCustomer ? [userId] : [],
    active: Boolean(coupon.active ?? true),
    apiManaged: true,
  };
}

function mapApiNotification(notification, userId) {
  return {
    ...notification,
    userId,
    at: timestamp(notification.at),
    read: Boolean(notification.read),
    apiManaged: true,
  };
}

function mapApiRestaurantCustomer(customer) {
  const userId = customer.id;
  return {
    id: userId,
    userId,
    user: { id: userId, name: customer.name, email: customer.email },
    visits: Number(customer.visits || 0),
    lifetimeSpend: Number(customer.spend || 0),
    coins: Number(customer.coins || 0),
    stamps: Number(customer.stamps || 0),
    orders: Number(customer.orders || 0),
    lastVisit: timestamp(customer.lastOrder),
    joinedAt: timestamp(customer.joinedAt),
    apiManaged: true,
  };
}

function clearPrivateData(db) {
  return {
    ...db,
    users: [],
    restaurants: db.restaurants.filter((restaurant) => !restaurant.apiManaged),
    menuItems: db.menuItems.filter((item) => !item.apiManaged),
    orders: [],
    restaurantCustomers: [],
    loyalty: {},
    coupons: [],
    campaigns: [],
    notifications: [],
    auditLogs: [],
  };
}

async function apiRequest(path, token, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('The Repeato API URL is not configured. Set VITE_API_URL to the deployed backend URL.');
  }
  const headers = { ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot connect to the Repeato API. Check that the backend and database are available.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.error || 'The Repeato API request failed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

async function fetchJsonResponse(url) {
  const response = await fetch(url);
  const contentType = response.headers.get('content-type') || '';
  const result = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;
  return { ok: response.ok, status: response.status, contentType, result };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === 4) {
        localStorage.removeItem(LEGACY_KEY);
        const removedIds = new Set(
          (parsed.restaurants || [])
            .filter((restaurant) => !restaurant.apiManaged && REMOVED_DEMO_RESTAURANT_IDS.has(restaurant.id))
            .filter((restaurant) => !(parsed.orders || []).some((order) => order.restaurantId === restaurant.id))
            .map((restaurant) => restaurant.id),
        );
        if (!removedIds.size) return parsed;
        return {
          ...parsed,
          restaurants: parsed.restaurants.filter((restaurant) => !removedIds.has(restaurant.id)),
          menuItems: (parsed.menuItems || []).filter((item) => !removedIds.has(item.restaurantId)),
          campaigns: (parsed.campaigns || []).filter((campaign) => !removedIds.has(campaign.restaurantId)),
          coupons: (parsed.coupons || []).map((coupon) => (
            removedIds.has(coupon.restaurantId)
              ? { ...coupon, restaurantId: null, active: false }
              : coupon
          )),
          loyalty: Object.fromEntries(
            Object.entries(parsed.loyalty || {}).filter(([, entry]) => !removedIds.has(entry.restaurantId)),
          ),
        };
      }
    }
    localStorage.removeItem(LEGACY_KEY);
  } catch { /* storage unavailable – fall back to public catalog defaults */ }
  return seed();
}
function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION)) || {}; } catch { return {}; }
}

const emptyCart = { restaurantId: null, items: {}, requestId: null, mode: 'takeaway', table: '', addressId: null, note: '' };

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    return {
      userId: saved.apiToken ? saved.userId : null,
      impersonatorId: null,
      apiToken: saved.apiToken || null,
      cart: { ...emptyCart },
    };
  });
  const [authStatus, setAuthStatus] = useState(() => (loadSession().apiToken ? 'checking' : 'anonymous'));
  const [authError, setAuthError] = useState('');

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore quota */ } }, [db]);
  useEffect(() => { try { localStorage.setItem(SESSION, JSON.stringify(session)); } catch { /* ignore */ } }, [session]);

  const currentUser = useMemo(() => db.users.find((u) => u.id === session.userId) || null, [db.users, session.userId]);
  const impersonator = useMemo(() => db.users.find((u) => u.id === session.impersonatorId) || null, [db.users, session.impersonatorId]);
  const defaultRestaurantSettingsRef = useRef(db.restaurants[0]?.settings);
  defaultRestaurantSettingsRef.current = db.restaurants[0]?.settings;

  const hasPendingWalletRefund = db.orders.some((order) => order.walletRefund?.status === 'pending');
  useEffect(() => {
    if (authStatus !== 'authenticated' || currentUser?.role !== 'customer' || !hasPendingWalletRefund || !session.apiToken) return undefined;
    let active = true;
    const refreshRefund = async () => {
      try {
        const [orderResult, me] = await Promise.all([
          apiRequest('/api/orders', session.apiToken),
          apiRequest('/api/me', session.apiToken),
        ]);
        if (!active) return;
        const orders = (orderResult.orders || []).map(mapApiOrder);
        const user = mapApiUser(me.user);
        setDb((d) => ({
          ...d,
          orders: [...d.orders.filter((order) => !order.apiManaged), ...orders],
          users: d.users.map((entry) => (entry.id === user.id ? { ...entry, wallet: user.wallet } : entry)),
        }));
      } catch (error) {
        console.error('Unable to refresh wallet refund status:', error);
      }
    };
    const timer = setInterval(refreshRefund, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authStatus, currentUser?.role, hasPendingWalletRefund, session.apiToken]);

  const logout = useCallback(() => {
    setDb((d) => clearPrivateData(d));
    setSession({ userId: null, impersonatorId: null, apiToken: null, cart: emptyCart });
    setAuthStatus('anonymous');
    setAuthError('');
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(SESSION);
      localStorage.removeItem(LEGACY_KEY);
    } catch { /* storage unavailable */ }
  }, []);

  const mergeApiRestaurants = useCallback((records) => {
    const mapped = records.map((restaurant) => mapApiRestaurant(restaurant, undefined, defaultRestaurantSettingsRef.current));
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
  }, []);

  const activateApiSession = useCallback((serverUser, token) => {
    const user = mapApiUser(serverUser);
    setDb((d) => ({ ...clearPrivateData(d), users: [user] }));
    setSession({ userId: user.id, impersonatorId: null, apiToken: token, cart: emptyCart });
    setAuthStatus('checking');
    setAuthError('');
    return user;
  }, []);

  useEffect(() => {
    const token = session.apiToken;
    if (!token) {
      setAuthStatus('anonymous');
      return undefined;
    }

    let active = true;
    setAuthStatus('checking');
    setDb((d) => clearPrivateData(d));

    const restoreSession = async () => {
      try {
        const me = await apiRequest('/api/me', token);
        if (!me?.user?.id || (session.userId && me.user.id !== session.userId)) {
          throw Object.assign(new Error('Your saved session is invalid. Please sign in again.'), { status: 401 });
        }

        const serverUser = me.user;
        const user = mapApiUser(serverUser);
        let privateData = { orders: [], restaurantCustomers: [], loyalty: {}, coupons: [], notifications: [] };
        let restaurants = [];
        let menuItems = [];
        let campaigns = [];

        if (serverUser.role === 'customer') {
          const [orderResult, loyaltyResult, couponResult, notificationResult, addressResult, restaurantResult] = await Promise.all([
            apiRequest('/api/orders', token),
            apiRequest('/api/loyalty', token),
            apiRequest('/api/coupons', token),
            apiRequest('/api/notifications', token),
            apiRequest('/api/addresses', token),
            apiRequest('/api/restaurants', token),
          ]);
          const loyalty = (loyaltyResult.loyalty || []).map((entry) => mapApiLoyalty(entry, user.id));
          user.myRestaurants = loyalty.map((entry) => entry.restaurantId);
          user.addresses = (addressResult.addresses || []).map((address) => ({ ...address, line: address.address }));
          privateData = {
            orders: (orderResult.orders || []).map(mapApiOrder),
            loyalty: Object.fromEntries(loyalty.map((entry) => [`${user.id}:${entry.restaurantId}`, entry])),
            coupons: (couponResult.coupons || []).map((coupon) => mapApiCoupon(coupon, user.id)),
            notifications: (notificationResult.notifications || []).map((notification) => mapApiNotification(notification, user.id)),
          };
          const restaurantsFromHistory = [
            ...privateData.orders.map((order) => order.restaurant),
            ...loyalty.map((entry) => entry.restaurant),
          ]
            .filter(Boolean)
            .map((restaurant) => mapApiRestaurant(restaurant, undefined, defaultRestaurantSettingsRef.current));
          const activeRestaurants = (restaurantResult.restaurants || []).map((restaurant) => mapApiRestaurant(restaurant, undefined, defaultRestaurantSettingsRef.current));
          restaurants = [...new Map([...restaurantsFromHistory, ...activeRestaurants].map((restaurant) => [restaurant.id, restaurant])).values()];
        } else if (serverUser.role === 'restaurant') {
          const [profileResult, orderResult, campaignResult, customerResult] = await Promise.all([
            apiRequest('/api/restaurant/profile', token),
            apiRequest('/api/orders', token),
            apiRequest('/api/campaigns', token),
            apiRequest('/api/restaurant/customers', token),
          ]);
          restaurants = (profileResult.restaurants || []).map((restaurant) => mapApiRestaurant(restaurant, user.id, defaultRestaurantSettingsRef.current));
          user.restaurantId = restaurants[0]?.id || null;
          user.onboarded = Boolean(user.restaurantId);
          privateData.orders = (orderResult.orders || []).map(mapApiOrder);
          privateData.restaurantCustomers = (customerResult.customers || []).map(mapApiRestaurantCustomer);
          campaigns = (campaignResult.campaigns || []).map((campaign) => ({
            ...campaign,
            startAt: campaign.startsAt ? timestamp(campaign.startsAt) : null,
            endAt: campaign.endsAt ? timestamp(campaign.endsAt) : null,
            apiManaged: true,
          }));
          const menus = await Promise.all(restaurants.map((restaurant) => apiRequest(`/api/restaurants/${restaurant.id}/menu`, token)));
          menuItems = menus.flatMap((result) => (result.menuItems || []).map((item) => ({ ...item, apiManaged: true })));
        }

        if (!active) return;
        setDb((d) => ({
          ...clearPrivateData(d),
          users: [user],
          restaurants: [...d.restaurants.filter((restaurant) => !restaurant.apiManaged), ...restaurants],
          menuItems: [...d.menuItems.filter((item) => !item.apiManaged), ...menuItems],
          orders: privateData.orders,
          restaurantCustomers: privateData.restaurantCustomers,
          loyalty: privateData.loyalty,
          coupons: privateData.coupons,
          notifications: privateData.notifications,
          campaigns,
        }));
        setSession((saved) => ({ ...saved, userId: user.id, impersonatorId: null }));
        setAuthError('');
        setAuthStatus('authenticated');
      } catch (error) {
        if (!active) return;
        if (error.status === 401) {
          logout();
          setAuthError(error.message);
        } else {
          setAuthError(error.message);
          setAuthStatus('error');
        }
      }
    };

    restoreSession();
    return () => { active = false; };
  }, [logout, session.apiToken]);

  const refreshActiveRestaurants = useCallback(async () => {
    if (!API_BASE_URL) {
      return catalogLoadError(
        'restaurants',
        "We couldn't load restaurants right now. Please try again.",
        'VITE_API_URL is not configured.',
      );
    }
    const now = Date.now();
    if (publicRestaurantsCache && now - publicRestaurantsCachedAt < PUBLIC_RESTAURANTS_CACHE_MS) {
      return { restaurants: mergeApiRestaurants(publicRestaurantsCache) };
    }
    try {
      if (!publicRestaurantsRequest) {
        publicRestaurantsRequest = fetchJsonResponse(`${API_BASE_URL}/api/restaurants`).finally(() => {
          publicRestaurantsRequest = null;
        });
      }
      const response = await publicRestaurantsRequest;
      if (!response.contentType.includes('application/json')) {
        return catalogLoadError(
          'restaurants',
          "We couldn't load restaurants right now. Please try again.",
          `Expected JSON from the API, received ${response.contentType || 'an unknown content type'}.`,
        );
      }
      if (!response.ok) {
        return catalogLoadError(
          'restaurants',
          "We couldn't load restaurants right now. Please try again.",
          `API request failed with status ${response.status}: ${response.result?.error || 'unknown error'}`,
        );
      }
      if (!Array.isArray(response.result?.restaurants)) {
        return catalogLoadError(
          'restaurants',
          "We couldn't load restaurants right now. Please try again.",
          'The API response did not contain a restaurant list.',
        );
      }
      publicRestaurantsCache = response.result.restaurants;
      publicRestaurantsCachedAt = now;
      return { restaurants: mergeApiRestaurants(response.result.restaurants) };
    } catch (error) {
      return catalogLoadError(
        'restaurants',
        "We couldn't load restaurants right now. Please try again.",
        error,
      );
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

  const refreshAdminUsers = useCallback(async () => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to load users.' };
    }
    try {
      const result = await apiRequest('/api/admin/users', session.apiToken);
      if (!Array.isArray(result?.users)) return { error: 'The API returned an invalid user list.' };
      const users = result.users.map((record) => ({
        ...mapApiUser(record),
        orderCount: Number(record.orderCount || 0),
        spend: Number(record.spend || 0),
        apiManaged: true,
      }));
      const apiUserIds = new Set(users.map((user) => user.id));
      setDb((d) => {
        const merged = new Map(users.map((user) => [user.id, user]));
        d.users.forEach((user) => {
          if (!apiUserIds.has(user.id) && (!user.apiManaged || user.id === session.userId)) {
            merged.set(user.id, user);
          }
        });
        return { ...d, users: [...merged.values()] };
      });
      return { users };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken, session.userId]);

  const refreshRestaurantMenu = useCallback(async (restaurantId) => {
    if (!API_BASE_URL) {
      return catalogLoadError(
        'this restaurant menu',
        "We couldn't load this menu right now. Please try again.",
        'VITE_API_URL is not configured.',
      );
    }
    const now = Date.now();
    const cached = restaurantMenuCache.get(restaurantId);
    if (cached && now - cached.cachedAt < RESTAURANT_MENU_CACHE_MS) {
      setDb((d) => ({
        ...d,
        menuItems: [
          ...d.menuItems.filter((item) => item.restaurantId !== restaurantId),
          ...cached.items,
        ],
      }));
      return { menuItems: cached.items };
    }
    try {
      if (!restaurantMenuRequests.has(restaurantId)) {
        restaurantMenuRequests.set(
          restaurantId,
          fetchJsonResponse(`${API_BASE_URL}/api/restaurants/${restaurantId}/menu`).finally(() => {
            restaurantMenuRequests.delete(restaurantId);
          }),
        );
      }
      const response = await restaurantMenuRequests.get(restaurantId);
      if (!response.contentType.includes('application/json')) {
        return catalogLoadError(
          'this restaurant menu',
          "We couldn't load this menu right now. Please try again.",
          `Expected JSON from the API, received ${response.contentType || 'an unknown content type'}.`,
        );
      }
      if (!response.ok) {
        return catalogLoadError(
          'this restaurant menu',
          "We couldn't load this menu right now. Please try again.",
          `API request failed with status ${response.status}: ${response.result?.error || 'unknown error'}`,
        );
      }
      if (!Array.isArray(response.result?.menuItems)) {
        return catalogLoadError(
          'this restaurant menu',
          "We couldn't load this menu right now. Please try again.",
          'The API response did not contain a menu item list.',
        );
      }
      const menuItems = response.result.menuItems.map((item) => ({ ...item, apiManaged: true }));
      restaurantMenuCache.set(restaurantId, { items: menuItems, cachedAt: now });
      setDb((d) => ({
        ...d,
        menuItems: [
          ...d.menuItems.filter((item) => item.restaurantId !== restaurantId),
          ...menuItems,
        ],
      }));
      return { menuItems };
    } catch (error) {
      return catalogLoadError(
        'this restaurant menu',
        "We couldn't load this menu right now. Please try again.",
        error,
      );
    }
  }, []);

  const audit = useCallback((action, target, actor) => {
    setDb((d) => {
      const a = actor || d.users.find((u) => u.id === session.userId);
      return { ...d, auditLogs: [{ id: uid('al'), at: Date.now(), actorId: a?.id, actorName: a?.name || 'System', actorRole: a?.role || 'system', action, target, ip: '49.37.12.8', device: navigator.userAgent.includes('Mobile') ? 'Mobile browser' : 'Desktop browser' }, ...d.auditLogs].slice(0, 500) };
    });
  }, [session.userId]);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const loginCustomer = useCallback(async (email, password) => {
    try {
      const result = await apiRequest('/api/auth/login', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (result?.user?.role !== 'customer' || !result.token) {
        return { error: 'Please use a customer account.' };
      }
      const user = activateApiSession(result.user, result.token);
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [activateApiSession]);

  const loginRestaurant = useCallback(async (email, password) => {
    try {
      const result = await apiRequest('/api/auth/login', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (result?.user?.role !== 'restaurant' || !result.token) {
        return { error: 'This account is not a restaurant partner account.' };
      }
      const user = activateApiSession(result.user, result.token);
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [activateApiSession]);

  const signupRestaurant = useCallback(async ({ name, email, phone, password }) => {
    try {
      const result = await apiRequest('/api/auth/signup', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role: 'restaurant' }),
      });
      if (result?.user?.role !== 'restaurant' || !result.token) {
        return { error: 'The server did not create a restaurant partner account.' };
      }
      const user = activateApiSession(result.user, result.token);
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [activateApiSession]);

  const loginAdmin = useCallback(async (email, password) => {
    try {
      const result = await apiRequest('/api/auth/login', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!result?.user || result.user.role !== 'admin' || !result.token) {
        return { error: "This account isn't an administrator. Sign in with an administrator account or continue to user login." };
      }
      const user = activateApiSession(result.user, result.token);
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [activateApiSession]);

  const verifyAdminSession = useCallback(async () => {
    try {
      const result = await apiRequest('/api/me', session.apiToken);
      return { user: result?.user };
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const signup = useCallback(async ({ name, email, phone, password }) => {
    try {
      const result = await apiRequest('/api/auth/signup', null, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role: 'customer' }),
      });
      if (result?.user?.role !== 'customer' || !result.token) {
        return { error: 'The server did not create a customer account.' };
      }
      const user = activateApiSession(result.user, result.token);
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [activateApiSession]);

  // Admin "view as" – lets admins walk through every page as any user
  const impersonate = useCallback((userId) => {
    const target = db.users.find((u) => u.id === userId);
    audit('admin.impersonate', target?.email);
    setSession((s) => ({ ...s, impersonatorId: s.impersonatorId || s.userId, userId, cart: emptyCart }));
  }, [db.users, audit]);
  const stopImpersonating = useCallback(() => setSession((s) => ({ ...s, userId: s.impersonatorId, impersonatorId: null, cart: emptyCart })), []);

  // ── Users ─────────────────────────────────────────────────────────────────
  const updateUser = useCallback((id, patch) => setDb((d) => ({ ...d, users: d.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) })), []);
  const updateProfile = useCallback(async (patch) => {
    if (currentUser?.role !== 'customer' || !session.apiToken) return { error: 'Please sign in again to update your profile.' };
    try {
      const result = await apiRequest('/api/me', session.apiToken, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: patch.name, phone: patch.phone || null }),
      });
      const user = { ...currentUser, ...mapApiUser(result.user), addresses: currentUser.addresses };
      setDb((d) => ({ ...d, users: d.users.map((entry) => (entry.id === user.id ? user : entry)) }));
      return { user };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser, session.apiToken]);

  const saveAddress = useCallback(async (address) => {
    if (currentUser?.role !== 'customer' || !session.apiToken) return { error: 'Please sign in again to update your addresses.' };
    try {
      const result = await apiRequest(address.id ? `/api/addresses/${address.id}` : '/api/addresses', session.apiToken, {
        method: address.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: address.label, address: address.line }),
      });
      const saved = { ...result.address, line: result.address.address };
      setDb((d) => ({
        ...d,
        users: d.users.map((user) => (user.id === currentUser.id
          ? { ...user, addresses: address.id
            ? user.addresses.map((entry) => (entry.id === address.id ? saved : entry))
            : [saved, ...user.addresses] }
          : user)),
      }));
      return { address: saved };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser, session.apiToken]);

  const deleteAddress = useCallback(async (addressId) => {
    if (currentUser?.role !== 'customer' || !session.apiToken) return { error: 'Please sign in again to update your addresses.' };
    try {
      await apiRequest(`/api/addresses/${addressId}`, session.apiToken, { method: 'DELETE' });
      setDb((d) => ({
        ...d,
        users: d.users.map((user) => (user.id === currentUser.id
          ? { ...user, addresses: user.addresses.filter((address) => address.id !== addressId) }
          : user)),
      }));
      return { ok: true };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser, session.apiToken]);

  const setUserStatus = useCallback(async (id, status) => {
    const user = db.users.find((entry) => entry.id === id);
    if (!user) return { error: 'User not found.' };
    if (user.apiManaged) {
      if (currentUser?.role !== 'admin' || !session.apiToken) {
        return { error: 'An authenticated admin session is required to update this user.' };
      }
      try {
        await apiRequest(`/api/admin/users/${encodeURIComponent(id)}/status`, session.apiToken, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
      } catch (error) {
        return { error: error.message };
      }
      restaurantMenuCache.delete(item.restaurantId);
    }
    updateUser(id, { status });
    if (!user.apiManaged) audit(`user.${status === 'blocked' ? 'block' : 'unblock'}`, user.email);
    return { ok: true };
  }, [currentUser?.role, db.users, session.apiToken, updateUser, audit]);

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
      const hasItems = Object.keys(items).length > 0;
      return {
        ...s,
        cart: {
          ...c,
          restaurantId: hasItems ? item.restaurantId : null,
          items,
          requestId: hasItems ? c.requestId || globalThis.crypto.randomUUID() : null,
        },
      };
    });
  }, []);
  const clearCart = useCallback(() => setSession((s) => ({ ...s, cart: { ...emptyCart } })), []);

  // ── Orders ────────────────────────────────────────────────────────────────
  const placeOrder = useCallback(async ({ restaurantId, lines, requestId, couponId, coinsToUse, walletToUse, note }) => {
    if (currentUser?.role !== 'customer' || !session.apiToken) return { error: 'Please sign in again before placing your order.' };
    if (!requestId) return { error: 'Your checkout session expired. Please return to your cart and try again.' };
    const restaurant = db.restaurants.find((entry) => entry.id === restaurantId);
    if (!restaurant?.apiManaged || lines.some(({ item }) => !item.apiManaged)) {
      return { error: 'This sample restaurant cannot accept orders. Please choose an active restaurant.' };
    }
    const coupon = db.coupons.find((entry) => entry.id === couponId);
    try {
      const created = await apiRequest('/api/orders', session.apiToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId,
          lines: lines.map(({ item, qty }) => ({ itemId: item.id, qty })),
          requestId,
          mode: 'takeaway',
          note,
          couponCode: coupon?.code,
          coinsToUse: Number(coinsToUse || 0),
          walletToUse: Number(walletToUse || 0),
          paymentMethod: 'cash',
        }),
      });
      if (!created?.order?.id) return { error: 'The server did not return the new order.' };

      const order = mapApiOrder({
        ...created.order,
        userId: currentUser.id,
        restaurantId,
        restaurant,
        restaurantName: restaurant?.name,
      });
      setDb((d) => ({
        ...d,
        orders: [order, ...d.orders.filter((entry) => entry.id !== order.id)],
      }));

      try {
        const [me, loyaltyResult, couponResult, notificationResult] = await Promise.all([
          apiRequest('/api/me', session.apiToken),
          apiRequest('/api/loyalty', session.apiToken),
          apiRequest('/api/coupons', session.apiToken),
          apiRequest('/api/notifications', session.apiToken),
        ]);
        const loyalty = (loyaltyResult.loyalty || []).map((entry) => mapApiLoyalty(entry, currentUser.id));
        const user = { ...currentUser, ...mapApiUser(me.user), myRestaurants: loyalty.map((entry) => entry.restaurantId), addresses: currentUser.addresses };
        setDb((d) => ({
          ...d,
          users: d.users.map((entry) => (entry.id === user.id ? user : entry)),
          loyalty: Object.fromEntries(loyalty.map((entry) => [`${user.id}:${entry.restaurantId}`, entry])),
          coupons: (couponResult.coupons || []).map((entry) => mapApiCoupon(entry, user.id)),
          notifications: (notificationResult.notifications || []).map((entry) => mapApiNotification(entry, user.id)),
        }));
        return { order };
      } catch {
        return { order, warning: 'Order placed, but some account details could not be refreshed.' };
      }
    } catch (error) {
      return {
        error: error.status >= 500
          ? 'We could not place your order right now. Your cart is unchanged; please try again.'
          : error.message,
      };
    }
  }, [currentUser, db.coupons, db.restaurants, session.apiToken]);

  const updateOrderStatus = useCallback(async (orderId, status) => {
    if (!session.apiToken) return { error: 'Please sign in again to update this order.' };
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, session.apiToken, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await apiRequest('/api/orders', session.apiToken);
      setDb((d) => ({ ...d, orders: (result.orders || []).map(mapApiOrder) }));
      return { ok: true };
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const refreshOrder = useCallback(async (orderId) => {
    if (!session.apiToken) return { error: 'Please sign in again to refresh this order.' };
    try {
      const result = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, session.apiToken);
      const order = mapApiOrder(result.order);
      setDb((d) => ({ ...d, orders: d.orders.map((entry) => (entry.id === orderId ? order : entry)) }));
      return { order };
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const submitOrderReview = useCallback(async (orderId, review) => {
    if (!session.apiToken) return { error: 'Please sign in again to submit your review.' };
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/reviews`, session.apiToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(review),
      });
      setDb((d) => ({
        ...d,
        orders: d.orders.map((order) => {
          if (order.id !== orderId) return order;
          const foodReviews = new Map(review.foodItems.map((item) => [item.orderItemId, item]));
          return {
            ...order,
            rating: review.restaurant?.rating ?? order.rating,
            reviewSubmitted: true,
            restaurantReview: review.restaurant
              ? { rating: review.restaurant.rating, feedback: review.restaurant.feedback }
              : order.restaurantReview,
            items: order.items.map((item) => {
              const itemReview = foodReviews.get(item.orderItemId);
              return itemReview
                ? { ...item, review: { rating: itemReview.rating, feedback: itemReview.feedback } }
                : item;
            }),
          };
        }),
      }));
      return { ok: true };
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const rateOrder = useCallback(async (orderId, rating) => {
    if (!session.apiToken) return { error: 'Please sign in again to rate this order.' };
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/rating`, session.apiToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating }),
      });
      setDb((d) => ({ ...d, orders: d.orders.map((order) => (order.id === orderId ? { ...order, rating } : order)) }));
      return { ok: true };
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const getAdminReviews = useCallback(async (page = 1, limit = 25, category = '', includeAverages = true) => {
    if (!session.apiToken) return { error: 'Please sign in again to view reviews.' };
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      includeAverages: String(includeAverages),
    });
    if (category) params.set('category', category);
    try {
      return await apiRequest(`/api/admin/reviews?${params}`, session.apiToken);
    } catch (error) {
      return { error: error.message };
    }
  }, [session.apiToken]);

  const getAdminCoupons = useCallback(async () => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to manage coupons.' };
    }
    try {
      const result = await apiRequest('/api/admin/coupons', session.apiToken);
      if (!Array.isArray(result?.coupons)) return { error: 'The API returned an invalid coupon list.' };
      return { coupons: result.coupons.map((coupon) => mapApiCoupon(coupon, currentUser.id)) };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.id, currentUser?.role, session.apiToken]);

  const getAdminCouponCustomers = useCallback(async (query = '') => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to search customers.' };
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    try {
      const result = await apiRequest(`/api/admin/coupon-customers?${params}`, session.apiToken);
      if (!Array.isArray(result?.customers)) return { error: 'The API returned an invalid customer list.' };
      return { customers: result.customers };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const getAdminCouponOptions = useCallback(async () => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to load coupon options.' };
    }
    try {
      const result = await apiRequest('/api/admin/coupon-options', session.apiToken);
      if (!Array.isArray(result?.restaurants) || !Array.isArray(result?.products)) {
        return { error: 'The API returned invalid coupon options.' };
      }
      return result;
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const createAdminCoupon = useCallback(async (coupon) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to create coupons.' };
    }
    try {
      return await apiRequest('/api/admin/coupons', session.apiToken, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(coupon),
      });
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const updateAdminCoupon = useCallback(async (couponId, coupon) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to update coupons.' };
    }
    try {
      return await apiRequest(`/api/admin/coupons/${encodeURIComponent(couponId)}`, session.apiToken, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(coupon),
      });
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const deleteAdminCoupon = useCallback(async (couponId) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to delete coupons.' };
    }
    try {
      return await apiRequest(`/api/admin/coupons/${encodeURIComponent(couponId)}`, session.apiToken, {
        method: 'DELETE',
      });
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const getAdminDashboard = useCallback(async () => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to load dashboard analytics.' };
    }
    try {
      return await apiRequest('/api/admin/dashboard', session.apiToken);
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const getAdminOrders = useCallback(async (filters = {}) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to view all orders.' };
    }
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    });
    try {
      const result = await apiRequest(`/api/orders?${params}`, session.apiToken);
      if (!Array.isArray(result?.orders)) return { error: 'The API returned an invalid order list.' };
      return { ...result, orders: result.orders.map(mapApiOrder) };
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const getAdminSales = useCallback(async (filters = {}) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to view restaurant sales.' };
    }
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    });
    try {
      return await apiRequest(`/api/admin/sales?${params}`, session.apiToken);
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const getAdminRestaurantSales = useCallback(async (restaurantId, filters = {}) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to view restaurant sales.' };
    }
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    });
    try {
      return await apiRequest(
        `/api/admin/sales/restaurants/${encodeURIComponent(restaurantId)}?${params}`,
        session.apiToken,
      );
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

  const exportAdminSales = useCallback(async (filters = {}) => {
    if (currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'Admin sign-in is required to export restaurant sales.' };
    }
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    });
    try {
      return await apiRequest(`/api/admin/sales/export?${params}`, session.apiToken);
    } catch (error) {
      return { error: error.message };
    }
  }, [currentUser?.role, session.apiToken]);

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
      publicRestaurantsCache = null;
      publicRestaurantsCachedAt = 0;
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
      publicRestaurantsCache = null;
      publicRestaurantsCachedAt = 0;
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

    publicRestaurantsCache = null;
    publicRestaurantsCachedAt = 0;
    updateRestaurant(id, { status }, `restaurant.${status}`);
    return { ok: true };
  }, [currentUser?.role, db.restaurants, session.apiToken, updateRestaurant]);

  const deleteRestaurant = useCallback(async (id) => {
    const restaurant = db.restaurants.find((entry) => entry.id === id);
    if (!restaurant) return { error: 'Restaurant not found.' };
    if (!restaurant.apiManaged || currentUser?.role !== 'admin' || !session.apiToken) {
      return { error: 'An authenticated admin session is required to delete this restaurant.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/restaurants/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.apiToken}` },
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) return { error: result?.error || 'Unable to delete restaurant.' };

      setDb((d) => ({
        ...d,
        restaurants: d.restaurants.filter((entry) => entry.id !== id),
        menuItems: d.menuItems.filter((item) => item.restaurantId !== id),
        campaigns: d.campaigns.filter((campaign) => campaign.restaurantId !== id),
        coupons: d.coupons.map((coupon) => (
          coupon.restaurantId === id ? { ...coupon, restaurantId: null, active: false } : coupon
        )),
        loyalty: Object.fromEntries(
          Object.entries(d.loyalty).filter(([, entry]) => entry.restaurantId !== id),
        ),
        users: d.users.map((user) => (
          user.restaurantId === id
            ? { ...user, restaurantId: null, onboarded: false, myRestaurants: (user.myRestaurants || []).filter((restaurantId) => restaurantId !== id) }
            : user
        )),
      }));
      publicRestaurantsCache = null;
      publicRestaurantsCachedAt = 0;
      restaurantMenuCache.delete(id);
      return { ok: true };
    } catch {
      return { error: 'Cannot connect to the Repeato API to delete this restaurant.' };
    }
  }, [currentUser?.role, db.restaurants, session.apiToken]);

  const upsertMenuItem = useCallback(async (item) => {
    const restaurant = db.restaurants.find((entry) => entry.id === item.restaurantId);
    if (!restaurant) return { error: 'Restaurant not found.' };

    let savedItem = { ...item };
    if (restaurant.apiManaged) {
      if (!session.apiToken || !['restaurant', 'admin'].includes(currentUser?.role)) {
        return { error: 'Restaurant owner sign-in is required to save menu items.' };
      }
      try {
        const result = await apiRequest(
          `/api/restaurants/${encodeURIComponent(item.restaurantId)}/menu/${encodeURIComponent(item.id || 'new')}`,
          session.apiToken,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: item.name,
              category: item.category,
              price: Number(item.price),
              emoji: item.emoji || '🍽️',
              desc: item.desc || '',
              image: item.image || '',
              veg: Boolean(item.veg),
              available: Boolean(item.available),
              bestseller: Boolean(item.bestseller),
            }),
          },
        );
        if (!result?.item?.id) return { error: 'The server did not return the saved menu item.' };
        savedItem = { ...result.item, apiManaged: true };
      } catch (error) {
        return { error: error.message };
      }
      restaurantMenuCache.delete(item.restaurantId);
    } else if (!savedItem.id) {
      savedItem.id = uid(`${item.restaurantId}-m`);
    }

    setDb((d) => ({
      ...d,
      menuItems: [
        ...d.menuItems.filter((entry) => entry.id !== savedItem.id),
        savedItem,
      ],
    }));
    audit('menu.item.upsert', savedItem.name);
    return { item: savedItem };
  }, [audit, currentUser?.role, db.restaurants, session.apiToken]);

  const deleteMenuItem = useCallback(async (itemId) => {
    const item = db.menuItems.find((entry) => entry.id === itemId);
    if (!item) return { error: 'Menu item not found.' };
    const restaurant = db.restaurants.find((entry) => entry.id === item.restaurantId);
    if (restaurant?.apiManaged) {
      if (!session.apiToken || !['restaurant', 'admin'].includes(currentUser?.role)) {
        return { error: 'Restaurant owner sign-in is required to delete menu items.' };
      }
      try {
        await apiRequest(
          `/api/restaurants/${encodeURIComponent(item.restaurantId)}/menu/${encodeURIComponent(itemId)}`,
          session.apiToken,
          { method: 'DELETE' },
        );
      } catch (error) {
        return { error: error.message };
      }
    }
    setDb((d) => ({ ...d, menuItems: d.menuItems.filter((entry) => entry.id !== itemId) }));
    audit('menu.item.delete', itemId);
    return { ok: true };
  }, [audit, currentUser?.role, db.menuItems, db.restaurants, session.apiToken]);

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
  const markNotificationsRead = useCallback(async (userId) => {
    if (session.apiToken && currentUser?.id === userId) {
      try {
        await apiRequest('/api/notifications/read', session.apiToken, { method: 'PATCH' });
      } catch (error) {
        return { error: error.message };
      }
    }
    setDb((d) => ({ ...d, notifications: d.notifications.map((notification) => (notification.userId === userId ? { ...notification, read: true } : notification)) }));
    return { ok: true };
  }, [currentUser?.id, session.apiToken]);
  const value = {
    db, currentUser, impersonator, cart, audit, authStatus, authError,
    loginCustomer, loginRestaurant, signupRestaurant, signup, loginAdmin, verifyAdminSession, apiToken: session.apiToken, logout, impersonate, stopImpersonating,
    refreshActiveRestaurants, refreshAdminRestaurants, refreshAdminUsers, refreshRestaurantMenu,
    updateUser, updateProfile, saveAddress, deleteAddress, setUserStatus, setCart, addToCart, clearCart,
    placeOrder, updateOrderStatus, refreshOrder, submitOrderReview, rateOrder, getAdminReviews,
    getAdminCoupons, getAdminCouponCustomers, getAdminCouponOptions, createAdminCoupon, updateAdminCoupon, deleteAdminCoupon,
    getAdminDashboard, getAdminOrders, getAdminSales, getAdminRestaurantSales, exportAdminSales,
    updateRestaurant, updateRestaurantRemote, createRestaurant, createRestaurantRemote, setRestaurantStatus, deleteRestaurant, upsertMenuItem, deleteMenuItem,
    createCampaign, updateCampaign, setCouponActive, updatePlatform, markNotificationsRead,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);

/** Convenience selectors */
export function useLoyalty(userId, restaurantId) {
  const { db } = useStore();
  return db.loyalty[`${userId}:${restaurantId}`] || { coins: 0, visits: 0, stamps: 0, lifetimeSpend: 0, lastVisit: 0 };
}
