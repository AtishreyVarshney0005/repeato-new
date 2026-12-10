import { useMemo } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { tierFor } from '../../lib/pricing.js';

export function useMyRestaurant() {
  const { db, currentUser } = useStore();
  return useMemo(() => {
    const restaurant = db.restaurants.find((r) => r.id === currentUser.restaurantId);
    const orders = db.orders.filter((o) => o.restaurantId === restaurant?.id);
    const menu = db.menuItems.filter((m) => m.restaurantId === restaurant?.id);
    const campaigns = db.campaigns.filter((c) => c.restaurantId === restaurant?.id);
    const coupons = db.coupons.filter((c) => c.restaurantId === restaurant?.id);
    const customers = Object.values(db.loyalty)
      .filter((l) => l.restaurantId === restaurant?.id)
      .map((l) => {
        const user = db.users.find((u) => u.id === l.userId);
        const days = Math.floor((Date.now() - l.lastVisit) / 86400000);
        return { ...l, id: l.userId, user, tier: tierFor(l.visits, db.platform).name, daysSince: days, segment: days > 21 ? 'lapsed' : l.visits >= 3 ? 'regular' : 'new' };
      })
      .filter((c) => c.user)
      .sort((a, b) => b.lifetimeSpend - a.lifetimeSpend);
    return { restaurant, orders, menu, campaigns, coupons, customers };
  }, [db, currentUser.restaurantId]);
}
