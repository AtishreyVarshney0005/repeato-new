import { useMemo } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { computeBill } from '../../lib/pricing.js';

/** Shared by Cart & Payment so both screens always show the identical bill. */
export function useCheckout() {
  const { db, cart, currentUser } = useStore();
  return useMemo(() => {
    const restaurant = db.restaurants.find((r) => r.id === cart.restaurantId) || null;
    if (!restaurant) return { restaurant: null, lines: [], bill: null };
    const lines = Object.entries(cart.items)
      .map(([id, qty]) => ({ item: db.menuItems.find((m) => m.id === id), qty }))
      .filter((l) => l.item);
    const L = db.loyalty[`${currentUser.id}:${restaurant.id}`] || { coins: 0, visits: 0, stamps: 0 };
    const coupon = db.coupons.find((c) => c.id === cart.couponId) || null;
    const bill = computeBill(lines, restaurant, db.platform, {
      mode: 'takeaway', coupon, coinsToUse: cart.coinsToUse || 0, walletToUse: cart.walletOn ? currentUser.wallet : 0,
      coinBalance: L.coins, walletBalance: currentUser.wallet, userId: currentUser.id,
    });
    const now = Date.now();
    const coupons = db.coupons.filter((c) => {
      const restaurantIds = c.restaurantIds || [];
      const restaurantEligible = restaurantIds.length
        ? restaurantIds.includes(restaurant.id)
        : (!c.restaurantId || c.restaurantId === restaurant.id);
      return c.active
        && c.visibleToCustomers !== false
        && (!c.startsAt || c.startsAt <= now)
        && (c.expiresAt == null || c.expiresAt > now)
        && (c.maxTotalUses == null || c.usageCount < c.maxTotalUses)
        && (c.maxUsesPerCustomer == null || c.usageCountForCustomer < c.maxUsesPerCustomer)
        && restaurantEligible
        && (!c.userId || c.userId === currentUser.id)
        && (c.targetAudience !== 'selected' || c.customerIds?.includes(currentUser.id) || c.userId === currentUser.id)
        && !c.usedBy?.includes(currentUser.id);
    });
    return { restaurant, lines, bill, loyalty: L, coupon, coupons };
  }, [db, cart, currentUser]);
}
